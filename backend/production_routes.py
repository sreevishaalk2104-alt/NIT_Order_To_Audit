from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import SessionLocal
from models import (
    BOM,
    BOMItem,
    Product,
    RawMaterial,
    ProductionRun,
    ProductionMaterial,
    StockLedger,
    FinishedGoodsLedger,
)
from auth import get_current_user, require_roles


router = APIRouter(
    prefix="/production",
    tags=["Production Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class ProductionMaterialInput(BaseModel):
    material_id: int
    actual_quantity: Decimal = Field(gt=0)


class ProductionCreate(BaseModel):
    bom_id: int
    batch_number: str
    production_date: date
    actual_good_output: Decimal = Field(gt=0)
    materials: list[ProductionMaterialInput] = Field(min_length=1)


# 1. View BOMs

@router.get("/boms")
def get_boms(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    boms = db.query(BOM).filter(BOM.is_active == True).all()

    result = []

    for bom in boms:
        product = db.query(Product).filter(
            Product.id == bom.product_id
        ).first()

        items = db.query(BOMItem).filter(
            BOMItem.bom_id == bom.id
        ).all()

        materials = []

        for item in items:
            material = db.query(RawMaterial).filter(
                RawMaterial.id == item.material_id
            ).first()

            materials.append({
                "material_id": item.material_id,
                "material_name": material.material_name if material else None,
                "planned_quantity": str(item.quantity_required)
            })

        result.append({
            "bom_id": bom.id,
            "bom_name": bom.bom_name,
            "product": product.product_name if product else None,
            "planned_output": str(bom.batch_output_qty),
            "output_unit": bom.output_unit,
            "materials": materials
        })

    return result


# 2. View production runs

@router.get("/runs")
def get_production_runs(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    runs = db.query(ProductionRun).order_by(
        ProductionRun.id.desc()
    ).all()

    return [
        {
            "id": run.id,
            "batch_number": run.batch_number,
            "bom_id": run.bom_id,
            "planned_output": str(run.planned_output),
            "actual_good_output": str(run.actual_good_output),
            "status": run.status,
            "production_date": str(run.production_date)
        }
        for run in runs
    ]


# 3. Create and post production run

@router.post("/runs")
def create_production_run(
    data: ProductionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PRODUCTION"))
):
    try:
        existing = db.query(ProductionRun).filter(
            ProductionRun.batch_number == data.batch_number
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Production batch number already exists"
            )

        bom = db.query(BOM).filter(
            BOM.id == data.bom_id,
            BOM.is_active == True
        ).first()

        if not bom:
            raise HTTPException(404, "Active BOM not found")

        if bom.batch_output_qty <= 0:
            raise HTTPException(400, "BOM output quantity must be positive")

        bom_items = db.query(BOMItem).filter(
            BOMItem.bom_id == bom.id
        ).all()

        if not bom_items:
            raise HTTPException(400, "BOM has no material items")

        expected_ids = {item.material_id for item in bom_items}
        submitted_ids = {item.material_id for item in data.materials}

        if expected_ids != submitted_ids or len(submitted_ids) != len(data.materials):
            raise HTTPException(
                400,
                "Submitted materials must exactly match the BOM materials"
            )

        product = db.query(Product).filter(
            Product.id == bom.product_id
        ).first()

        if not product:
            raise HTTPException(404, "Finished product not found")

        material_inputs = {
            item.material_id: item.actual_quantity
            for item in data.materials
        }

        material_records = []

        # Validate stock and calculate weighted average costs.
        for bom_item in bom_items:
            material = db.query(RawMaterial).filter(
                RawMaterial.id == bom_item.material_id,
                RawMaterial.is_active == True
            ).first()

            if not material:
                raise HTTPException(
                    404,
                    f"Material ID {bom_item.material_id} not found"
                )

            actual_quantity = material_inputs[bom_item.material_id]

            ledger_entries = db.query(StockLedger).filter(
                StockLedger.material_id == material.id
            ).all()

            available_stock = sum(
                (row.quantity_in or Decimal("0"))
                - (row.quantity_out or Decimal("0"))
                for row in ledger_entries
            )

            if actual_quantity > available_stock:
                raise HTTPException(
                    400,
                    f"Insufficient stock for {material.material_name}. "
                    f"Available: {available_stock}"
                )

            incoming_entries = [
                row for row in ledger_entries
                if row.quantity_in and row.quantity_in > 0
            ]

            total_in = sum(
                (row.quantity_in or Decimal("0"))
                for row in incoming_entries
            )

            if total_in <= 0:
                raise HTTPException(
                    400,
                    f"No incoming stock cost found for {material.material_name}"
                )

            weighted_cost = sum(
                (row.quantity_in * (row.unit_cost or Decimal("0")))
                for row in incoming_entries
            ) / total_in

            weighted_cost = weighted_cost.quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            )

            material_records.append({
                "material": material,
                "planned_quantity": bom_item.quantity_required,
                "actual_quantity": actual_quantity,
                "unit_cost": weighted_cost
            })

        # Create production run.
        production_run = ProductionRun(
            bom_id=bom.id,
            batch_number=data.batch_number,
            planned_output=bom.batch_output_qty,
            actual_good_output=data.actual_good_output,
            status="POSTED",
            production_date=data.production_date
        )

        db.add(production_run)
        db.flush()

        # Record raw material consumption.
        for record in material_records:
            material = record["material"]

            db.add(ProductionMaterial(
                production_run_id=production_run.id,
                material_id=material.id,
                planned_quantity=record["planned_quantity"],
                actual_quantity=record["actual_quantity"],
                unit_cost=record["unit_cost"]
            ))

            db.add(StockLedger(
                material_id=material.id,
                transaction_type="PRODUCTION_ISSUE",
                reference_number=data.batch_number,
                quantity_in=Decimal("0"),
                quantity_out=record["actual_quantity"],
                unit_cost=record["unit_cost"]
            ))

        # Record finished goods output.
        db.add(FinishedGoodsLedger(
            product_id=product.id,
            production_run_id=production_run.id,
            transaction_type="PRODUCTION_OUTPUT",
            reference_number=data.batch_number,
            quantity_in=data.actual_good_output,
            quantity_out=Decimal("0")
        ))

        db.commit()
        db.refresh(production_run)

        return {
            "message": "Production run posted successfully",
            "production_run_id": production_run.id,
            "batch_number": production_run.batch_number,
            "status": production_run.status,
            "planned_output": str(production_run.planned_output),
            "actual_good_output": str(production_run.actual_good_output),
            "raw_material_stock_updated": True,
            "finished_goods_stock_updated": True
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()
        print("Production posting error:", error)
        raise HTTPException(
            500,
            "Unable to post production run"
        )