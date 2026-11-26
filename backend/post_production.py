from datetime import date
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError

from database import SessionLocal
from models import (
    BOM,
    BOMItem,
    Product,
    RawMaterial,
    StockLedger,
    ProductionRun,
    ProductionMaterial,
    FinishedGoodsLedger
)


BATCH_NUMBER = "PROD-MUR-001"
REFERENCE_NUMBER = "PROD-MUR-001"

# Actual benchmark consumption
ACTUAL_CONSUMPTION = {
    "RM-FLOUR": Decimal("40"),
    "RM-OIL": Decimal("10.5"),
    "RM-SPICE": Decimal("1.2"),
    "RM-POUCH": Decimal("194"),
    "RM-CARTON": Decimal("9")
}

PLANNED_OUTPUT = Decimal("200")
ACTUAL_GOOD_OUTPUT = Decimal("188")


def get_current_stock(db, material_id):
    result = db.query(
        func.coalesce(
            func.sum(StockLedger.quantity_in - StockLedger.quantity_out),
            0
        )
    ).filter(
        StockLedger.material_id == material_id
    ).scalar()

    return Decimal(str(result))


def get_average_cost(db, material_id):
    result = db.query(
        func.sum(StockLedger.quantity_in * StockLedger.unit_cost),
        func.sum(StockLedger.quantity_in)
    ).filter(
        StockLedger.material_id == material_id,
        StockLedger.quantity_in > 0
    ).one()

    total_value = Decimal(str(result[0] or 0))
    total_quantity = Decimal(str(result[1] or 0))

    if total_quantity == 0:
        raise ValueError("No purchase or opening cost found.")

    return (total_value / total_quantity).quantize(
        Decimal("0.01")
    )


def post_production():

    db = SessionLocal()

    try:
        # 1. Prevent duplicate production posting
        existing_run = db.query(ProductionRun).filter(
            ProductionRun.batch_number == BATCH_NUMBER
        ).first()

        if existing_run:
            print("This production batch has already been posted!")
            return

        # 2. Find the active BOM
        bom = db.query(BOM).filter(
            BOM.bom_name == "Murukku Standard Recipe",
            BOM.is_active == True
        ).first()

        if not bom:
            raise ValueError("Murukku BOM not found.")

        product = db.query(Product).filter(
            Product.id == bom.product_id
        ).first()

        if not product:
            raise ValueError("Product not found.")

        bom_items = db.query(BOMItem).filter(
            BOMItem.bom_id == bom.id
        ).all()

        if not bom_items:
            raise ValueError("No materials found in BOM.")

        # 3. Create the production run
        production_run = ProductionRun(
            bom_id=bom.id,
            batch_number=BATCH_NUMBER,
            planned_output=PLANNED_OUTPUT,
            actual_good_output=ACTUAL_GOOD_OUTPUT,
            status="POSTED",
            production_date=date.today()
        )

        db.add(production_run)
        db.flush()

        # 4. Process every BOM material
        for bom_item in bom_items:

            material = db.query(RawMaterial).filter(
                RawMaterial.id == bom_item.material_id
            ).first()

            if not material:
                raise ValueError("Raw material not found.")

            sku = material.sku

            if sku not in ACTUAL_CONSUMPTION:
                raise ValueError(f"Missing actual quantity for {sku}")

            planned_quantity = (
                Decimal(str(bom_item.quantity_required))
                * PLANNED_OUTPUT
                / Decimal(str(bom.batch_output_qty))
            )

            actual_quantity = ACTUAL_CONSUMPTION[sku]

            if actual_quantity < 0:
                raise ValueError("Consumption cannot be negative.")

            # Check available inventory
            current_stock = get_current_stock(db, material.id)

            if current_stock < actual_quantity:
                raise ValueError(
                    f"Insufficient stock for {material.material_name}. "
                    f"Available: {current_stock}, Required: {actual_quantity}"
                )

            # Get weighted average material cost
            unit_cost = get_average_cost(db, material.id)

            # 5. Record production material consumption
            production_material = ProductionMaterial(
                production_run_id=production_run.id,
                material_id=material.id,
                planned_quantity=planned_quantity,
                actual_quantity=actual_quantity,
                unit_cost=unit_cost
            )

            db.add(production_material)

            # 6. Reduce raw material stock through ledger
            stock_entry = StockLedger(
                material_id=material.id,
                transaction_type="PRODUCTION_ISSUE",
                reference_number=f"{REFERENCE_NUMBER}-{sku}",
                quantity_in=Decimal("0"),
                quantity_out=actual_quantity,
                unit_cost=unit_cost
            )

            db.add(stock_entry)

        # 7. Increase finished goods stock
        finished_goods_entry = FinishedGoodsLedger(
            product_id=product.id,
            production_run_id=production_run.id,
            transaction_type="PRODUCTION_OUTPUT",
            reference_number=REFERENCE_NUMBER,
            quantity_in=ACTUAL_GOOD_OUTPUT,
            quantity_out=Decimal("0")
        )

        db.add(finished_goods_entry)

        # 8. Commit everything together
        db.commit()

        print("\nPRODUCTION POSTED SUCCESSFULLY!")
        print("--------------------------------")
        print("Batch Number:", BATCH_NUMBER)
        print("Product:", product.product_name)
        print("Planned Output:", PLANNED_OUTPUT)
        print("Actual Good Output:", ACTUAL_GOOD_OUTPUT)
        print("Yield Variance: -6%")
        print("--------------------------------")
        print("Raw material stock reduced.")
        print("Finished goods stock increased by 188 packets.")

    except (ValueError, SQLAlchemyError) as error:
        db.rollback()
        print("\nPRODUCTION POSTING FAILED!")
        print("Reason:", error)

    except Exception as error:
        db.rollback()
        print("\nUnexpected error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    post_production()