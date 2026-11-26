from datetime import date
from decimal import Decimal

from database import SessionLocal
from models import Supplier, Purchase, PurchaseItem, RawMaterial, StockLedger


db = SessionLocal()

try:
    # 1. Find or create supplier
    supplier = db.query(Supplier).filter_by(
        supplier_name="Benchmark Flour Supplier"
    ).first()

    if not supplier:
        supplier = Supplier(
            supplier_name="Benchmark Flour Supplier",
            state="Tamil Nadu",
            phone="9999999999"
        )
        db.add(supplier)
        db.flush()

    # 2. Check whether invoice already exists
    invoice_number = "PUR-FLOUR-001"

    purchase = db.query(Purchase).filter_by(
        supplier_invoice_number=invoice_number
    ).first()

    if purchase and purchase.status == "POSTED":
        print("This purchase has already been posted!")
    elif purchase:
        print("An existing draft invoice was found.")
        print("Please inspect it before proceeding.")
    else:
        # 3. Find flour
        flour = db.query(RawMaterial).filter_by(
            sku="RM-FLOUR"
        ).first()

        if not flour:
            raise ValueError("Flour material not found!")

        # 4. Create purchase invoice
        purchase = Purchase(
            supplier_id=supplier.id,
            supplier_invoice_number=invoice_number,
            purchase_date=date.today(),
            status="DRAFT",
            total_amount=Decimal("2700.00")
        )

        db.add(purchase)
        db.flush()

        # 5. Add purchase item
        item = PurchaseItem(
            purchase_id=purchase.id,
            material_id=flour.id,
            quantity=Decimal("60"),
            unit_cost=Decimal("45.00"),
            line_total=Decimal("2700.00")
        )

        db.add(item)

        # 6. Record stock movement
        ledger_entry = StockLedger(
            material_id=flour.id,
            transaction_type="PURCHASE",
            reference_number=invoice_number,
            quantity_in=Decimal("60"),
            quantity_out=Decimal("0"),
            unit_cost=Decimal("45.00")
        )

        db.add(ledger_entry)

        # 7. Post invoice
        purchase.status = "POSTED"

        db.commit()

        print("Purchase posted successfully!")
        print("Material: Flour")
        print("Quantity: 60 kg")
        print("Rate: Rs. 45/kg")
        print("Total: Rs. 2700")
        print("Purchase status: POSTED")

except Exception as error:
    db.rollback()
    print("Purchase failed:", error)

finally:
    db.close()