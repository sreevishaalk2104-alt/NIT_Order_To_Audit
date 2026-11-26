import models  # Register core models and foreign keys

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import SessionLocal

from models import Customer

from sales_models import (
    Dispatch,
    SalesOrder,
    SalesInvoice
)

from auth import get_current_user


router = APIRouter(
    prefix="/dispatches",
    tags=["Dispatch Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ==========================================
# VIEW ALL DISPATCH RECORDS
# ==========================================

@router.get("/")
def get_dispatches(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    records = (
        db.query(
            Dispatch,
            SalesOrder,
            Customer,
            SalesInvoice
        )
        .join(
            SalesOrder,
            Dispatch.sales_order_id == SalesOrder.id
        )
        .join(
            Customer,
            SalesOrder.customer_id == Customer.id
        )
        .outerjoin(
            SalesInvoice,
            Dispatch.invoice_id == SalesInvoice.id
        )
        .order_by(Dispatch.id.desc())
        .all()
    )

    dispatches = []

    total_quantity = 0

    for dispatch, order, customer, invoice in records:

        quantity = float(dispatch.dispatched_quantity or 0)

        total_quantity += quantity

        dispatches.append({
            "id": dispatch.id,
            "dispatch_number": dispatch.dispatch_number,
            "sales_order_id": order.id,
            "order_number": order.order_number,
            "customer_id": customer.id,
            "customer_name": customer.customer_name,
            "customer_state": customer.state,
            "invoice_number": (
                invoice.invoice_number if invoice else None
            ),
            "dispatch_date": str(dispatch.dispatch_date),
            "dispatched_quantity": str(
                dispatch.dispatched_quantity
            ),
            "status": dispatch.status
        })

    return {
        "total_dispatches": len(dispatches),
        "total_dispatched_quantity": str(total_quantity),
        "dispatches": dispatches
    }


# ==========================================
# VIEW DISPATCH SUMMARY
# ==========================================

@router.get("/summary")
def get_dispatch_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    records = db.query(Dispatch).all()

    total_dispatches = len(records)

    total_quantity = sum(
        float(record.dispatched_quantity or 0)
        for record in records
    )

    dispatched_count = sum(
        1 for record in records
        if record.status.upper() == "DISPATCHED"
    )

    partial_count = sum(
        1 for record in records
        if record.status.upper() == "PARTIALLY_DISPATCHED"
    )

    return {
        "total_dispatches": total_dispatches,
        "total_dispatched_quantity": str(total_quantity),
        "dispatched_count": dispatched_count,
        "partially_dispatched_count": partial_count
    }


# ==========================================
# VIEW INDIVIDUAL DISPATCH
# ==========================================

@router.get("/{dispatch_id}")
def get_dispatch_details(
    dispatch_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    record = (
        db.query(
            Dispatch,
            SalesOrder,
            Customer,
            SalesInvoice
        )
        .join(
            SalesOrder,
            Dispatch.sales_order_id == SalesOrder.id
        )
        .join(
            Customer,
            SalesOrder.customer_id == Customer.id
        )
        .outerjoin(
            SalesInvoice,
            Dispatch.invoice_id == SalesInvoice.id
        )
        .filter(Dispatch.id == dispatch_id)
        .first()
    )

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Dispatch record not found"
        )

    dispatch, order, customer, invoice = record

    return {
        "id": dispatch.id,
        "dispatch_number": dispatch.dispatch_number,
        "order_number": order.order_number,
        "customer_name": customer.customer_name,
        "customer_state": customer.state,
        "invoice_number": (
            invoice.invoice_number if invoice else None
        ),
        "dispatch_date": str(dispatch.dispatch_date),
        "dispatched_quantity": str(
            dispatch.dispatched_quantity
        ),
        "status": dispatch.status
    }