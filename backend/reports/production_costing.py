from decimal import Decimal, ROUND_HALF_UP

from database import SessionLocal
from models import (
    ProductionRun,
    ProductionMaterial,
    ProductionExpense,
    RawMaterial
)


def money(value):
    return Decimal(value).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def generate_production_costing(batch_number):

    db = SessionLocal()

    try:
        batch = db.query(ProductionRun).filter(
            ProductionRun.batch_number == batch_number
        ).first()

        if not batch:
            print("Production batch not found!")
            return

        materials = (
            db.query(ProductionMaterial, RawMaterial)
            .join(
                RawMaterial,
                ProductionMaterial.material_id == RawMaterial.id
            )
            .filter(
                ProductionMaterial.production_run_id == batch.id
            )
            .all()
        )

        expenses = db.query(ProductionExpense).filter(
            ProductionExpense.production_run_id == batch.id
        ).all()

        material_total = Decimal("0.00")
        expense_total = Decimal("0.00")

        print("\n========================================")
        print("       PRODUCTION COSTING REPORT")
        print("========================================")

        print("Batch Number:", batch.batch_number)
        print("Planned Output:", batch.planned_output)
        print("Actual Good Output:", batch.actual_good_output)

        print("\nRAW MATERIAL COST")
        print("----------------------------------------")

        for material, raw_material in materials:

            quantity = Decimal(material.actual_quantity)
            unit_cost = Decimal(material.unit_cost)

            line_cost = quantity * unit_cost
            material_total += line_cost

            print(
                f"{raw_material.material_name}: "
                f"{quantity} x ₹{unit_cost} = ₹{money(line_cost)}"
            )

        print("----------------------------------------")
        print("Total Raw Material Cost: ₹", money(material_total))

        print("\nPRODUCTION EXPENSES")
        print("----------------------------------------")

        for expense in expenses:

            amount = Decimal(expense.amount)
            expense_total += amount

            print(
                f"{expense.expense_type}: "
                f"₹{money(amount)}"
            )

        print("----------------------------------------")
        print("Total Production Expenses: ₹", money(expense_total))

        total_cost = material_total + expense_total

        actual_output = Decimal(batch.actual_good_output)

        if actual_output <= 0:
            print("Cannot calculate unit cost: output is zero.")
            return

        cost_per_packet = total_cost / actual_output

        print("\nFINAL COST SUMMARY")
        print("----------------------------------------")
        print("Raw Material Cost: ₹", money(material_total))
        print("Labour and Utilities: ₹", money(expense_total))
        print("Total Production Cost: ₹", money(total_cost))
        print("Good Packets Produced:", actual_output)
        print("Cost Per Packet: ₹", money(cost_per_packet))
        print("========================================")

    except Exception as error:
        print("Production Costing Error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    generate_production_costing("PROD-MUR-001")