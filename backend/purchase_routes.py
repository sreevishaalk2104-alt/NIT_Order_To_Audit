from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Supplier, Purchase, PurchaseItem, RawMaterial, StockLedger
from auth import get_current_user, require_roles


router = APIRouter(
    prefix="/purchases",
    tags=["Purchase Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ==========================================
# REQUEST SCHEMAS
# ==========================================

class SupplierCreate(BaseModel):
    supplier_name: str
    gst_number: str | None = None
    state: str | None = None
    phone: str | None = None
    address: str | None = None


class PurchaseItemCreate(BaseModel):
    material_id: int
    quantity: Decimal = Field(gt=0)
    unit_cost: Decimal = Field(ge=0)


class PurchaseCreate(BaseModel):
    supplier_id: int
    supplier_invoice_number: str
    purchase_date: date
    items: list[PurchaseItemCreate] = Field(min_length=1)


# ==========================================
# 1. CREATE SUPPLIER
# ==========================================

@router.post("/suppliers")
def create_supplier(
    data: SupplierCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "ACCOUNTANT"))
):
    supplier = Supplier(**data.model_dump())

    db.add(supplier)
    db.commit()
    db.refresh(supplier)

    return {
        "message": "Supplier created successfully",
        "supplier_id": supplier.id,
        "supplier_name": supplier.supplier_name
    }


# ==========================================
# 2. VIEW SUPPLIERS
# ==========================================

@router.get("/suppliers")
def get_suppliers(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    suppliers = db.query(Supplier).filter(
        Supplier.is_active == True
    ).all()

    return [
        {
            "id": supplier.id,
            "supplier_name": supplier.supplier_name,
            "state": supplier.state,
            "gst_number": supplier.gst_number
        }
        for supplier in suppliers
    ]


# ==========================================
# 3. CREATE PURCHASE
# ==========================================

@router.post("/")
def create_purchase(
    data: PurchaseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "ACCOUNTANT"))
):
    supplier = db.query(Supplier).filter(
        Supplier.id == data.supplier_id,
        Supplier.is_active == True
    ).first()

    if not supplier:
        raise HTTPException(404, "Supplier not found")

    existing = db.query(Purchase).filter(
        Purchase.supplier_invoice_number == data.supplier_invoice_number
    ).first()

    if existing:
        raise HTTPException(409, "Purchase invoice number already exists")

    if len({item.material_id for item in data.items}) != len(data.items):
        raise HTTPException(
            400,
            "Each material should appear only once in a purchase"
        )

    try:
        purchase = Purchase(
            supplier_id=data.supplier_id,
            supplier_invoice_number=data.supplier_invoice_number,
            purchase_date=data.purchase_date,
            status="DRAFT",
            total_amount=Decimal("0.00")
        )

        db.add(purchase)
        db.flush()

        total = Decimal("0.00")

        for item in data.items:
            material = db.query(RawMaterial).filter(
                RawMaterial.id == item.material_id,
                RawMaterial.is_active == True
            ).first()

            if not material:
                raise HTTPException(
                    404,
                    f"Material ID {item.material_id} not found"
                )

            line_total = (
                item.quantity * item.unit_cost
            ).quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            )

            purchase_item = PurchaseItem(
                purchase_id=purchase.id,
                material_id=item.material_id,
                quantity=item.quantity,
                unit_cost=item.unit_cost,
                line_total=line_total
            )

            db.add(purchase_item)
            total += line_total

        purchase.total_amount = total.quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP
        )

        db.commit()
        db.refresh(purchase)

        return {
            "message": "Purchase created successfully",
            "purchase_id": purchase.id,
            "invoice_number": purchase.supplier_invoice_number,
            "status": purchase.status,
            "total_amount": str(purchase.total_amount)
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to create purchase")


# ==========================================
# 4. VIEW ALL PURCHASES
# ==========================================

@router.get("/")
def get_purchases(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    purchases = db.query(Purchase).order_by(
        Purchase.id.desc()
    ).all()

    return [
        {
            "id": purchase.id,
            "supplier_id": purchase.supplier_id,
            "invoice_number": purchase.supplier_invoice_number,
            "purchase_date": str(purchase.purchase_date),
            "status": purchase.status,
            "total_amount": str(purchase.total_amount)
        }
        for purchase in purchases
    ]


# ==========================================
# 5. POST PURCHASE AND UPDATE STOCK
# ==========================================

@router.post("/{purchase_id}/post")
def post_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "ACCOUNTANT"))
):
    try:
        purchase = db.query(Purchase).filter(
            Purchase.id == purchase_id
        ).with_for_update().first()

        if not purchase:
            raise HTTPException(404, "Purchase not found")

        if purchase.status != "DRAFT":
            raise HTTPException(
                400,
                "Only draft purchases can be posted"
            )

        items = db.query(PurchaseItem).filter(
            PurchaseItem.purchase_id == purchase_id
        ).all()

        if not items:
            raise HTTPException(
                400,
                "Purchase has no items"
            )

        for item in items:
            ledger_entry = StockLedger(
                material_id=item.material_id,
                transaction_type="PURCHASE_IN",
                reference_number=purchase.supplier_invoice_number,
                quantity_in=item.quantity,
                quantity_out=Decimal("0"),
                unit_cost=item.unit_cost
            )

            db.add(ledger_entry)

        purchase.status = "POSTED"

        db.commit()

        return {
            "message": "Purchase posted successfully",
            "purchase_id": purchase.id,
            "invoice_number": purchase.supplier_invoice_number,
            "status": purchase.status,
            "stock_updated": True
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to post purchase")