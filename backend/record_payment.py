from decimal import Decimal
from datetime import date

from sqlalchemy import func

from database import SessionLocal
from sales_models import SalesInvoice, Payment


# ==========================================
# BENCHMARK PAYMENT DETAILS
# ==========================================

INVOICE_NUMBER = "INV-2026-001"
PAYMENT_REFERENCE = "PAY-2026-001"
PAYMENT_AMOUNT = Decimal("4000.00")
PAYMENT_MODE = "BANK_TRANSFER"


# ==========================================
# RECORD PAYMENT
# ==========================================

def record_payment():

    db = SessionLocal()

    try:

        # STEP 1: Find and lock invoice
        invoice = (
            db.query(SalesInvoice)
            .filter(
                SalesInvoice.invoice_number == INVOICE_NUMBER
            )
            .with_for_update()
            .first()
        )

        if invoice is None:
            raise Exception("Invoice not found!")

        if invoice.status != "POSTED":
            raise Exception("Invoice is not posted!")

        # STEP 2: Check duplicate payment
        existing_payment = (
            db.query(Payment)
            .filter(
                Payment.payment_reference == PAYMENT_REFERENCE
            )
            .first()
        )

        if existing_payment:

            total_received = (
                db.query(func.coalesce(func.sum(Payment.amount), 0))
                .filter(Payment.invoice_id == invoice.id)
                .scalar()
            )

            outstanding = (
                Decimal(str(invoice.total_amount))
                - Decimal(str(total_received))
            )

            print("\nPAYMENT ALREADY RECORDED!")
            print("Invoice:", INVOICE_NUMBER)
            print("Total Received: Rs.", total_received)
            print("Outstanding: Rs.", outstanding)

            return

        # STEP 3: Calculate previous payments
        previous_paid = (
            db.query(func.coalesce(func.sum(Payment.amount), 0))
            .filter(Payment.invoice_id == invoice.id)
            .scalar()
        )

        previous_paid = Decimal(str(previous_paid))
        invoice_total = Decimal(str(invoice.total_amount))

        outstanding_before = invoice_total - previous_paid

        # STEP 4: Validate payment
        if PAYMENT_AMOUNT <= Decimal("0.00"):
            raise Exception("Invalid payment amount!")

        if PAYMENT_AMOUNT > outstanding_before:
            raise Exception("Payment exceeds outstanding balance!")

        # STEP 5: Create payment
        payment = Payment(
            invoice_id=invoice.id,
            payment_reference=PAYMENT_REFERENCE,
            payment_date=date.today(),
            amount=PAYMENT_AMOUNT,
            payment_mode=PAYMENT_MODE
        )

        db.add(payment)

        # STEP 6: Commit transaction
        db.commit()

        # STEP 7: Calculate balance
        total_received = previous_paid + PAYMENT_AMOUNT
        outstanding_after = invoice_total - total_received

        collection_status = (
            "PAID"
            if outstanding_after == Decimal("0.00")
            else "PARTIALLY PAID"
        )

        # STEP 8: Display result
        print("\n========================================")
        print("     PAYMENT RECORDED SUCCESSFULLY!")
        print("========================================")

        print("Invoice Number      :", INVOICE_NUMBER)
        print("Payment Reference   :", PAYMENT_REFERENCE)
        print("Payment Mode        :", PAYMENT_MODE)

        print("----------------------------------------")

        print("Invoice Amount      : Rs.", invoice_total)
        print("Previous Payments   : Rs.", previous_paid)
        print("Current Payment     : Rs.", PAYMENT_AMOUNT)
        print("Total Received      : Rs.", total_received)
        print("Outstanding Balance : Rs.", outstanding_after)

        print("----------------------------------------")

        print("Collection Status   :", collection_status)

        print("========================================")

    except Exception as error:

        db.rollback()

        print("\nPAYMENT RECORDING FAILED!")
        print("Reason:", error)

    finally:

        db.close()


if __name__ == "__main__":
    record_payment()