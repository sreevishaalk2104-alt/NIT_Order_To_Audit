from decimal import Decimal
from database import SessionLocal
from models import Product

db = SessionLocal()

try:
    product = db.query(Product).filter_by(
        sku="FG-MUR-200"
    ).first()

    if not product:
        product = Product(
            product_name="Murukku 200g",
            sku="FG-MUR-200",
            unit="packet",
            selling_price=Decimal("50.00"),
            gst_rate=Decimal("5.00")
        )

        db.add(product)
        db.commit()

        print("Murukku product created successfully!")

    else:
        print("Murukku product already exists!")

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()