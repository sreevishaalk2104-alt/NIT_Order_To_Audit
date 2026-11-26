from decimal import Decimal

from database import SessionLocal
from models import RawMaterial, StockLedger


opening_stock = [
    {
        "name": "Flour",
        "sku": "RM-FLOUR",
        "unit": "kg",
        "quantity": Decimal("100"),
        "cost": Decimal("42.00"),
    },
    {
        "name": "Oil",
        "sku": "RM-OIL",
        "unit": "L",
        "quantity": Decimal("30"),
        "cost": Decimal("140.00"),
    },
    {
        "name": "Spice",
        "sku": "RM-SPICE",
        "unit": "kg",
        "quantity": Decimal("5"),
        "cost": Decimal("200.00"),
    },
    {
        "name": "Pouches",
        "sku": "RM-POUCH",
        "unit": "pieces",
        "quantity": Decimal("500"),
        "cost": Decimal("2.50"),
    },
    {
        "name": "Cartons",
        "sku": "RM-CARTON",
        "unit": "pieces",
        "quantity": Decimal("30"),
        "cost": Decimal("15.00"),
    },
]


db = SessionLocal()

try:
    for item in opening_stock:

        material = db.query(RawMaterial).filter_by(
            sku=item["sku"]
        ).first()

        if not material:
            material = RawMaterial(
                material_name=item["name"],
                sku=item["sku"],
                unit=item["unit"],
            )
            db.add(material)
            db.flush()

        reference = f"OPENING-2026-{item['sku']}"

        existing_entry = db.query(StockLedger).filter_by(
            reference_number=reference
        ).first()

        if not existing_entry:
            ledger_entry = StockLedger(
                material_id=material.id,
                transaction_type="OPENING_STOCK",
                reference_number=reference,
                quantity_in=item["quantity"],
                quantity_out=Decimal("0"),
                unit_cost=item["cost"],
            )

            db.add(ledger_entry)

    db.commit()
    print("Opening stock initialized successfully!")

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()