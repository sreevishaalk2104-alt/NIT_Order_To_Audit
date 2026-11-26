from decimal import Decimal
from database import SessionLocal
from models import ProductionRun, ProductionExpense

db = SessionLocal()

try:
    batch = db.query(ProductionRun).filter(
        ProductionRun.batch_number == "PROD-MUR-001"
    ).first()

    if not batch:
        raise Exception("Production batch not found!")

    expenses = [
        {
            "expense_type": "LABOUR",
            "description": "Production labour charges",
            "amount": Decimal("1200.00"),
            "reference_number": "EXP-MUR-001"
        },
        {
            "expense_type": "UTILITIES",
            "description": "Gas and electricity charges",
            "amount": Decimal("600.00"),
            "reference_number": "EXP-MUR-002"
        }
    ]

    for expense in expenses:
        existing = db.query(ProductionExpense).filter(
            ProductionExpense.reference_number
            == expense["reference_number"]
        ).first()

        if existing:
            print(
                f"Already recorded: "
                f"{expense['reference_number']}"
            )
            continue

        record = ProductionExpense(
            production_run_id=batch.id,
            expense_type=expense["expense_type"],
            description=expense["description"],
            amount=expense["amount"],
            reference_number=expense["reference_number"]
        )

        db.add(record)

    db.commit()

    print("\nPRODUCTION EXPENSES RECORDED SUCCESSFULLY")

    records = db.query(ProductionExpense).filter(
        ProductionExpense.production_run_id == batch.id
    ).all()

    total = sum(
        (record.amount for record in records),
        Decimal("0.00")
    )

    for record in records:
        print(
            record.expense_type,
            "₹",
            record.amount
        )

    print("------------------------------")
    print("TOTAL EXPENSE: ₹", total)

except Exception as error:
    db.rollback()
    print("ERROR:", error)

finally:
    db.close()