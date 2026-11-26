from decimal import Decimal

from database import SessionLocal
from models import Product, FinishedGoodsLedger


def seed_opening_finished_goods():

    db = SessionLocal()

    try:
        # Find Murukku product
        product = db.query(Product).filter(
            Product.sku == "FG-MUR-200"
        ).first()

        if not product:
            raise ValueError("Murukku product not found!")

        # Prevent duplicate opening stock
        existing_entry = db.query(FinishedGoodsLedger).filter(
            FinishedGoodsLedger.reference_number == "OPENING-FG-MUR-200"
        ).first()

        if existing_entry:
            print("Opening finished goods stock already exists!")
            return

        # Record opening finished goods stock
        opening_stock = FinishedGoodsLedger(
            product_id=product.id,
            production_run_id=None,
            transaction_type="OPENING_STOCK",
            reference_number="OPENING-FG-MUR-200",
            quantity_in=Decimal("50"),
            quantity_out=Decimal("0")
        )

        db.add(opening_stock)
        db.commit()

        print("Opening finished goods stock added successfully!")
        print("Product:", product.product_name)
        print("Opening Stock: 50 packets")

    except Exception as error:
        db.rollback()
        print("Error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    seed_opening_finished_goods()