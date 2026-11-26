import models

from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import SessionLocal
from auth import get_current_user, require_roles

from sales_models import (
    SalesInvoice,
    Payment,
    SalesOrder,
    SalesAuditLog
)


router = APIRouter(
    prefix="/payments",
    tags=["Payment Management"]
)


# ==========================================
# DATABASE CONNECTION
# ==========================================

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# ==========================================
# MONEY FORMAT
# ==========================================

CENT = Decimal("0.01")


def money(value):
    return Decimal(str(value)).quantize(
        CENT,
        rounding=ROUND_HALF_UP
    )


# ==========================================
# PAYMENT REQUEST SCHEMA
# ==========================================

class PaymentRequest(BaseModel):

    invoice_id: int = Field(gt=0)

    payment_reference: str = Field(
        min_length=3,
        max_length=100
    )

    amount: Decimal = Field(gt=0)

    payment_mode: str = Field(
        min_length=2,
        max_length=50
    )


# ==========================================
# PAYMENT HISTORY
# ==========================================

@router.get("/")
def get_all_payments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    payments = db.query(Payment).order_by(
        Payment.id.desc()
    ).all()

    return {
        "total_payments": len(payments),

        "payments": [
            {
                "id": payment.id,
                "invoice_id": payment.invoice_id,
                "payment_reference": payment.payment_reference,
                "payment_date": str(payment.payment_date),
                "amount": str(payment.amount),
                "payment_mode": payment.payment_mode
            }
            for payment in payments
        ]
    }


# ==========================================
# RECORD CUSTOMER PAYMENT
# ==========================================

@router.post("/record")
def record_payment(
    request: PaymentRequest,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    try:

        # 1. Find invoice
        invoice = db.query(SalesInvoice).filter(
            SalesInvoice.id == request.invoice_id
        ).with_for_update().first()

        if not invoice:
            raise HTTPException(
                status_code=404,
                detail="Invoice not found"
            )

        if invoice.status != "POSTED":
            raise HTTPException(
                status_code=400,
                detail="Payment can only be recorded against a posted invoice"
            )

        # 2. Check duplicate payment reference
        existing_payment = db.query(Payment).filter(
            Payment.payment_reference == request.payment_reference
        ).first()

        if existing_payment:
            raise HTTPException(
                status_code=409,
                detail="Payment reference already exists"
            )

        # 3. Calculate previous payments
        previous_payments = db.query(
            func.coalesce(func.sum(Payment.amount), 0)
        ).filter(
            Payment.invoice_id == invoice.id
        ).scalar()

        previous_payments = money(previous_payments)

        invoice_total = money(invoice.total_amount)

        outstanding = money(
            invoice_total - previous_payments
        )

        payment_amount = money(request.amount)

        if payment_amount <= 0:
            raise HTTPException(
                status_code=400,
                detail="Payment amount must be greater than zero"
            )

        # 4. Prevent overpayment
        if payment_amount > outstanding:
            raise HTTPException(
                status_code=400,
                detail=f"Payment exceeds outstanding balance of Rs. {outstanding}"
            )

        # 5. Create payment
        payment = Payment(
            invoice_id=invoice.id,
            payment_reference=request.payment_reference,
            payment_date=date.today(),
            amount=payment_amount,
            payment_mode=request.payment_mode.upper()
        )

        db.add(payment)

        # Flush to obtain payment ID before commit
        db.flush()

        # 6. Create audit log
        order = db.query(SalesOrder).filter(
            SalesOrder.id == invoice.sales_order_id
        ).first()

        if order:
            db.add(
                SalesAuditLog(
                    sales_order_id=order.id,
                    action="PAYMENT_RECORDED",
                    performed_by=current_user.id,
                    remarks=(
                        f"Payment {request.payment_reference} "
                        f"of Rs. {payment_amount} recorded"
                    )
                )
            )

        # 7. Calculate updated balance
        total_received = money(
            previous_payments + payment_amount
        )

        remaining_balance = money(
            invoice_total - total_received
        )

        if remaining_balance == Decimal("0.00"):
            payment_status = "PAID"

        elif total_received > Decimal("0.00"):
            payment_status = "PARTIALLY_PAID"

        else:
            payment_status = "UNPAID"

        db.commit()
        db.refresh(payment)

        return {
            "message": "Payment recorded successfully",

            "payment_id": payment.id,

            "invoice_number": invoice.invoice_number,

            "payment_reference": payment.payment_reference,

            "payment_amount": str(payment_amount),

            "total_received": str(total_received),

            "invoice_total": str(invoice_total),

            "outstanding_balance": str(remaining_balance),

            "payment_status": payment_status
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Duplicate payment reference or database constraint violation"
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to record payment"
        )


# ==========================================
# PAYMENTS FOR A PARTICULAR INVOICE
# ==========================================

@router.get("/invoice/{invoice_id}")
def get_invoice_payments(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    invoice = db.query(SalesInvoice).filter(
        SalesInvoice.id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found"
        )

    payments = db.query(Payment).filter(
        Payment.invoice_id == invoice_id
    ).order_by(Payment.id.asc()).all()

    total_received = money(
        sum(
            (Decimal(str(payment.amount)) for payment in payments),
            Decimal("0.00")
        )
    )

    invoice_total = money(invoice.total_amount)

    outstanding = money(
        invoice_total - total_received
    )

    if outstanding == Decimal("0.00"):
        payment_status = "PAID"

    elif total_received > Decimal("0.00"):
        payment_status = "PARTIALLY_PAID"

    else:
        payment_status = "UNPAID"

    return {
        "invoice_number": invoice.invoice_number,

        "invoice_total": str(invoice_total),

        "total_received": str(total_received),

        "outstanding_balance": str(outstanding),

        "payment_status": payment_status,

        "payments": [
            {
                "payment_id": payment.id,
                "reference": payment.payment_reference,
                "date": str(payment.payment_date),
                "amount": str(payment.amount),
                "mode": payment.payment_mode
            }
            for payment in payments
        ]
    }


# ==========================================
# RECEIVABLES REPORT
# ==========================================

@router.get("/receivables/report")
def get_receivables_report(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    invoices = db.query(SalesInvoice).filter(
        SalesInvoice.status == "POSTED"
    ).order_by(SalesInvoice.id.asc()).all()

    report = []

    total_invoiced = Decimal("0.00")
    total_received = Decimal("0.00")
    total_outstanding = Decimal("0.00")

    for invoice in invoices:

        received = db.query(
            func.coalesce(func.sum(Payment.amount), 0)
        ).filter(
            Payment.invoice_id == invoice.id
        ).scalar()

        received = money(received)

        invoice_amount = money(invoice.total_amount)

        outstanding = money(
            invoice_amount - received
        )

        if outstanding == Decimal("0.00"):
            status = "PAID"

        elif received > Decimal("0.00"):
            status = "PARTIALLY_PAID"

        else:
            status = "UNPAID"

        report.append({
            "invoice_number": invoice.invoice_number,

            "invoice_amount": str(invoice_amount),

            "received_amount": str(received),

            "outstanding_amount": str(outstanding),

            "payment_status": status
        })

        total_invoiced += invoice_amount
        total_received += received
        total_outstanding += outstanding

    return {
        "receivables_summary": {
            "total_invoiced": str(money(total_invoiced)),
            "total_received": str(money(total_received)),
            "total_outstanding": str(money(total_outstanding))
        },

        "invoice_details": report
    }


# ==========================================
# PAYMENT DETAILS
# ==========================================

@router.get("/{payment_id}")
def get_payment_details(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    payment = db.query(Payment).filter(
        Payment.id == payment_id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Payment not found"
        )

    return {
        "payment_id": payment.id,
        "invoice_id": payment.invoice_id,
        "payment_reference": payment.payment_reference,
        "payment_date": str(payment.payment_date),
        "amount": str(payment.amount),
        "payment_mode": payment.payment_mode
    }