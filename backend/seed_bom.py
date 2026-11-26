from decimal import Decimal

from database import SessionLocal
from models import Product, RawMaterial, BOM, BOMItem


db = SessionLocal()

try:
    # 1. Find Murukku product
    product = db.query(Product).filter_by(
        sku="FG-MUR-200"
    ).first()

    if not product:
        raise ValueError("Murukku product not found!")

    # 2. Check existing BOM
    bom = db.query(BOM).filter_by(
        product_id=product.id,
        bom_name="Murukku Standard Recipe"
    ).first()

    if bom:
        print("BOM already exists!")

    else:
        # 3. Create BOM
        bom = BOM(
            product_id=product.id,
            bom_name="Murukku Standard Recipe",
            batch_output_qty=Decimal("200"),
            output_unit="packets"
        )

        db.add(bom)
        db.flush()

        # 4. Define ingredients
        ingredients = [
            ("RM-FLOUR", Decimal("40")),
            ("RM-OIL", Decimal("10")),
            ("RM-SPICE", Decimal("1.2")),
            ("RM-POUCH", Decimal("200")),
            ("RM-CARTON", Decimal("10")),
        ]

        # 5. Add BOM items
        for sku, quantity in ingredients:
            material = db.query(RawMaterial).filter_by(
                sku=sku
            ).first()

            if not material:
                raise ValueError(f"Material not found: {sku}")

            db.add(
                BOMItem(
                    bom_id=bom.id,
                    material_id=material.id,
                    quantity_required=quantity
                )
            )

        db.commit()

        print("Murukku BOM created successfully!")
        print("Planned batch output: 200 packets")
        print("Five raw materials linked successfully!")

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()