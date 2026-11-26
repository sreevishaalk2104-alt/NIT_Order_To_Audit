import models

from datetime import date, datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import SessionLocal
from auth import require_roles

from models import (
    User,
    StockLedger,
    FinishedGoodsLedger,
    Purchase,
    ProductionRun
)

from sales_models import (
    SalesAuditLog,
    SalesOrder,
    SalesInvoice,
    Payment
)


router = APIRouter(
    prefix="/audit",
    tags=["Audit Management"]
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
# SERIALIZATION HELPER
# ==========================================

def serialize_model(record):

    if record is None:
        return None

    result = {}

    for column in record.__table__.columns:

        value = getattr(record, column.key)

        if isinstance(value, (datetime, date)):
            value = value.isoformat()

        elif value is not None:
            value = str(value) if not isinstance(
                value, (int, float, bool)
            ) else value

        result[column.key] = value

    return result


# ==========================================
# 1. SALES AUDIT LOGS
# ==========================================

@router.get("/logs")
def get_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    records = (
        db.query(SalesAuditLog, SalesOrder, User)
        .join(
            SalesOrder,
            SalesAuditLog.sales_order_id == SalesOrder.id
        )
        .outerjoin(
            User,
            SalesAuditLog.performed_by == User.id
        )
        .order_by(
            SalesAuditLog.created_at.desc()
        )
        .limit(limit)
        .all()
    )

    result = []

    for log, order, user in records:

        if user:
            performed_by_name = user.full_name
            attribution_status = "ATTRIBUTED"

        else:
            performed_by_name = "Unattributed historical record"
            attribution_status = "UNATTRIBUTED"

        result.append({
            "audit_id": log.id,
            "sales_order_id": order.id,
            "order_number": order.order_number,
            "action": log.action,
            "performed_by": log.performed_by,
            "performed_by_name": performed_by_name,
            "attribution_status": attribution_status,
            "remarks": log.remarks,
            "timestamp": (
                log.created_at.isoformat()
                if log.created_at else None
            )
        })

    return {
        "total_records": len(result),
        "audit_logs": result
    }


# ==========================================
# 2. RAW MATERIAL STOCK MOVEMENTS
# ==========================================

@router.get("/inventory/raw-materials")
def get_raw_material_audit(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    movements = db.query(
        StockLedger
    ).order_by(
        StockLedger.created_at.desc()
    ).all()

    return {
        "total_movements": len(movements),
        "movements": [
            serialize_model(movement)
            for movement in movements
        ]
    }


# ==========================================
# 3. FINISHED GOODS MOVEMENTS
# ==========================================

@router.get("/inventory/finished-goods")
def get_finished_goods_audit(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    movements = db.query(
        FinishedGoodsLedger
    ).order_by(
        FinishedGoodsLedger.created_at.desc()
    ).all()

    return {
        "total_movements": len(movements),
        "movements": [
            serialize_model(movement)
            for movement in movements
        ]
    }


# ==========================================
# 4. PURCHASE TRANSACTION HISTORY
# ==========================================

@router.get("/purchases")
def get_purchase_audit(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    purchases = db.query(
        Purchase
    ).order_by(
        Purchase.id.desc()
    ).all()

    return {
        "total_purchases": len(purchases),
        "purchase_records": [
            serialize_model(purchase)
            for purchase in purchases
        ]
    }


# ==========================================
# 5. PRODUCTION TRANSACTION HISTORY
# ==========================================

@router.get("/production")
def get_production_audit(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    production_runs = db.query(
        ProductionRun
    ).order_by(
        ProductionRun.id.desc()
    ).all()

    return {
        "total_production_runs": len(production_runs),
        "production_records": [
            serialize_model(run)
            for run in production_runs
        ]
    }


# ==========================================
# 6. PAYMENT TRANSACTION HISTORY
# ==========================================

@router.get("/payments")
def get_payment_audit(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    payments = db.query(
        Payment
    ).order_by(
        Payment.id.desc()
    ).all()

    result = []

    for payment in payments:

        invoice = db.query(
            SalesInvoice
        ).filter(
            SalesInvoice.id == payment.invoice_id
        ).first()

        result.append({
            "payment_id": payment.id,
            "payment_reference": payment.payment_reference,
            "invoice_number": (
                invoice.invoice_number if invoice else None
            ),
            "payment_date": str(payment.payment_date),
            "amount": str(payment.amount),
            "payment_mode": payment.payment_mode
        })

    return {
        "total_payment_records": len(result),
        "payment_records": result
    }


# ==========================================
# 7. COMPLETE AUDIT SUMMARY
# ==========================================

@router.get("/summary")
def get_audit_summary(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    sales_count = db.query(
        SalesAuditLog
    ).count()

    raw_material_movements = db.query(
        StockLedger
    ).count()

    finished_goods_movements = db.query(
        FinishedGoodsLedger
    ).count()

    purchase_count = db.query(
        Purchase
    ).count()

    production_count = db.query(
        ProductionRun
    ).count()

    invoice_count = db.query(
        SalesInvoice
    ).count()

    payment_count = db.query(
        Payment
    ).count()

    return {
        "audit_summary": {
            "sales_audit_events": sales_count,
            "raw_material_movements": raw_material_movements,
            "finished_goods_movements": finished_goods_movements,
            "purchase_records": purchase_count,
            "production_runs": production_count,
            "invoices": invoice_count,
            "payment_records": payment_count
        },
        "status": "success",
        "message": "Audit summary generated successfully"
    }