from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import SessionLocal
from models import (
    RawMaterial,
    StockLedger,
    Product,
    FinishedGoodsLedger,
)

from auth import get_current_user, require_roles


router = APIRouter(
    prefix="/inventory",
    tags=["Inventory Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def decimal_value(value):
    return Decimal(str(value or 0))


# ==========================================
# 1. VIEW ALL RAW MATERIALS
# ==========================================

@router.get("/materials")
def get_materials(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    materials = db.query(RawMaterial).filter(
        RawMaterial.is_active == True
    ).order_by(RawMaterial.material_name).all()

    return [
        {
            "id": material.id,
            "material_name": material.material_name,
            "sku": material.sku,
            "unit": material.unit
        }
        for material in materials
    ]


# ==========================================
# 2. VIEW RAW MATERIAL STOCK SUMMARY
# ==========================================

@router.get("/stock")
def get_stock_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    materials = db.query(RawMaterial).filter(
        RawMaterial.is_active == True
    ).order_by(RawMaterial.material_name).all()

    stock_summary = []

    for material in materials:
        result = db.query(
            func.coalesce(func.sum(StockLedger.quantity_in), 0),
            func.coalesce(func.sum(StockLedger.quantity_out), 0)
        ).filter(
            StockLedger.material_id == material.id
        ).first()

        quantity_in = decimal_value(result[0])
        quantity_out = decimal_value(result[1])

        closing_stock = quantity_in - quantity_out

        stock_summary.append({
            "material_id": material.id,
            "material_name": material.material_name,
            "sku": material.sku,
            "unit": material.unit,
            "quantity_in": str(quantity_in),
            "quantity_out": str(quantity_out),
            "closing_stock": str(closing_stock)
        })

    return {
        "total_materials": len(stock_summary),
        "stock": stock_summary
    }


# ==========================================
# 3. VIEW RAW MATERIAL STOCK LEDGER
# ==========================================

@router.get("/ledger")
def get_stock_ledger(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    entries = db.query(
        StockLedger,
        RawMaterial.material_name,
        RawMaterial.sku
    ).join(
        RawMaterial,
        StockLedger.material_id == RawMaterial.id
    ).order_by(
        StockLedger.created_at.desc(),
        StockLedger.id.desc()
    ).all()

    return [
        {
            "ledger_id": entry.StockLedger.id,
            "material_name": entry.material_name,
            "sku": entry.sku,
            "transaction_type": entry.StockLedger.transaction_type,
            "reference_number": entry.StockLedger.reference_number,
            "quantity_in": str(entry.StockLedger.quantity_in),
            "quantity_out": str(entry.StockLedger.quantity_out),
            "unit_cost": str(entry.StockLedger.unit_cost),
            "created_at": entry.StockLedger.created_at
        }
        for entry in entries
    ]


# ==========================================
# 4. VIEW FINISHED GOODS STOCK
# ==========================================

@router.get("/finished-goods")
def get_finished_goods_stock(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    products = db.query(Product).filter(
        Product.is_active == True
    ).order_by(Product.product_name).all()

    stock_summary = []

    for product in products:
        result = db.query(
            func.coalesce(
                func.sum(FinishedGoodsLedger.quantity_in), 0
            ),
            func.coalesce(
                func.sum(FinishedGoodsLedger.quantity_out), 0
            )
        ).filter(
            FinishedGoodsLedger.product_id == product.id
        ).first()

        quantity_in = decimal_value(result[0])
        quantity_out = decimal_value(result[1])

        closing_stock = quantity_in - quantity_out

        stock_summary.append({
            "product_id": product.id,
            "product_name": product.product_name,
            "sku": product.sku,
            "unit": product.unit,
            "quantity_in": str(quantity_in),
            "quantity_out": str(quantity_out),
            "closing_stock": str(closing_stock)
        })

    return {
        "total_products": len(stock_summary),
        "finished_goods": stock_summary
    }


# ==========================================
# 5. VIEW FINISHED GOODS LEDGER
# ==========================================

@router.get("/finished-goods/ledger")
def get_finished_goods_ledger(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    entries = db.query(
        FinishedGoodsLedger,
        Product.product_name,
        Product.sku
    ).join(
        Product,
        FinishedGoodsLedger.product_id == Product.id
    ).order_by(
        FinishedGoodsLedger.created_at.desc(),
        FinishedGoodsLedger.id.desc()
    ).all()

    return [
        {
            "ledger_id": entry.FinishedGoodsLedger.id,
            "product_name": entry.product_name,
            "sku": entry.sku,
            "transaction_type": entry.FinishedGoodsLedger.transaction_type,
            "reference_number": entry.FinishedGoodsLedger.reference_number,
            "quantity_in": str(entry.FinishedGoodsLedger.quantity_in),
            "quantity_out": str(entry.FinishedGoodsLedger.quantity_out),
            "created_at": entry.FinishedGoodsLedger.created_at
        }
        for entry in entries
    ]


# ==========================================
# 6. CREATE RAW MATERIAL
# ==========================================

@router.post("/materials")
def create_material(
    material_name: str,
    sku: str,
    unit: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    existing = db.query(RawMaterial).filter(
        RawMaterial.sku == sku
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Material SKU already exists"
        )

    material = RawMaterial(
        material_name=material_name,
        sku=sku,
        unit=unit,
        is_active=True
    )

    db.add(material)
    db.commit()
    db.refresh(material)

    return {
        "message": "Raw material created successfully",
        "material_id": material.id,
        "sku": material.sku
    }