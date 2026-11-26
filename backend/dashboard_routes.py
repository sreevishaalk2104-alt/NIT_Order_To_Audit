import models
import sales_models

from decimal import Decimal
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, extract

from database import SessionLocal

from auth import get_current_user, require_roles

from models import (
    User,
    Customer,
    RawMaterial,
    Product,
    StockLedger,
    FinishedGoodsLedger,
    ProductionRun,
)

from sales_models import (
    SalesOrder,
    SalesInvoice,
    Payment,
    Dispatch,
)


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def money(value):
    return float(value or Decimal("0.00"))


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            "ADMIN",
            "ACCOUNTANT",
            "SALESMAN",
            "PRODUCTION"
        )
    )
):

    # --------------------------------
    # SALES SUMMARY
    # --------------------------------

    posted_invoices = db.query(
        SalesInvoice
    ).filter(
        SalesInvoice.status == "POSTED"
    ).all()

    total_sales = sum(
        (invoice.total_amount for invoice in posted_invoices),
        Decimal("0.00")
    )

    invoice_count = len(posted_invoices)

    total_collected = Decimal("0.00")

    for invoice in posted_invoices:
        received = db.query(
            func.coalesce(func.sum(Payment.amount), 0)
        ).filter(
            Payment.invoice_id == invoice.id
        ).scalar()

        total_collected += Decimal(str(received or 0))

    outstanding = total_sales - total_collected

    # --------------------------------
    # PRODUCTION SUMMARY
    # --------------------------------

    production_output = db.query(
        func.coalesce(
            func.sum(ProductionRun.actual_good_output), 0
        )
    ).filter(
        ProductionRun.status == "POSTED"
    ).scalar()

    production_batches = db.query(
        ProductionRun
    ).filter(
        ProductionRun.status == "POSTED"
    ).count()

    # --------------------------------
    # RAW MATERIAL STOCK
    # --------------------------------

    raw_materials = db.query(
        RawMaterial
    ).filter(
        RawMaterial.is_active == True
    ).all()

    raw_stock = []

    for material in raw_materials:

        quantity_in = db.query(
            func.coalesce(func.sum(StockLedger.quantity_in), 0)
        ).filter(
            StockLedger.material_id == material.id
        ).scalar()

        quantity_out = db.query(
            func.coalesce(func.sum(StockLedger.quantity_out), 0)
        ).filter(
            StockLedger.material_id == material.id
        ).scalar()

        balance = Decimal(str(quantity_in or 0)) - Decimal(
            str(quantity_out or 0)
        )

        raw_stock.append({
            "material_id": material.id,
            "material_name": material.material_name,
            "sku": material.sku,
            "unit": material.unit,
            "quantity": float(balance)
        })

    # --------------------------------
    # FINISHED GOODS STOCK
    # --------------------------------

    products = db.query(
        Product
    ).filter(
        Product.is_active == True
    ).all()

    finished_goods = []

    for product in products:

        quantity_in = db.query(
            func.coalesce(
                func.sum(FinishedGoodsLedger.quantity_in), 0
            )
        ).filter(
            FinishedGoodsLedger.product_id == product.id
        ).scalar()

        quantity_out = db.query(
            func.coalesce(
                func.sum(FinishedGoodsLedger.quantity_out), 0
            )
        ).filter(
            FinishedGoodsLedger.product_id == product.id
        ).scalar()

        balance = Decimal(str(quantity_in or 0)) - Decimal(
            str(quantity_out or 0)
        )

        finished_goods.append({
            "product_id": product.id,
            "product_name": product.product_name,
            "sku": product.sku,
            "quantity": float(balance)
        })

    # --------------------------------
    # RECENT SALES ORDERS
    # --------------------------------

    recent_orders = db.query(
        SalesOrder
    ).order_by(
        SalesOrder.created_at.desc()
    ).limit(5).all()

    recent_order_data = []

    for order in recent_orders:

        customer = db.query(Customer).filter(
            Customer.id == order.customer_id
        ).first()

        recent_order_data.append({
            "order_number": order.order_number,
            "customer_name": (
                customer.customer_name if customer else "Unknown"
            ),
            "order_date": (
                order.order_date.isoformat()
                if order.order_date else None
            ),
            "status": order.status,
            "total_quantity": float(order.total_quantity or 0),
            "subtotal": money(order.subtotal)
        })

    # --------------------------------
    # MONTHLY SALES - CURRENT YEAR
    # --------------------------------

    current_year = date.today().year

    monthly_results = db.query(
        extract("month", SalesInvoice.invoice_date).label("month"),
        func.sum(SalesInvoice.total_amount).label("total")
    ).filter(
        SalesInvoice.status == "POSTED",
        extract("year", SalesInvoice.invoice_date) == current_year
    ).group_by(
        extract("month", SalesInvoice.invoice_date)
    ).all()

    monthly_sales = [
        {
            "month": month,
            "total": 0.0
        }
        for month in range(1, 13)
    ]

    for result in monthly_results:
        month_number = int(result.month)
        monthly_sales[month_number - 1]["total"] = money(result.total)

    # --------------------------------
    # FINAL RESPONSE
    # --------------------------------

    return {
        "status": "success",

        "sales": {
            "total_sales": money(total_sales),
            "total_collected": money(total_collected),
            "outstanding": money(outstanding),
            "invoice_count": invoice_count
        },

        "production": {
            "total_output": float(production_output or 0),
            "production_batches": production_batches
        },

        "inventory": {
            "raw_material_types": len(raw_materials),
            "raw_materials": raw_stock,
            "finished_goods": finished_goods
        },

        "recent_orders": recent_order_data,

        "monthly_sales": monthly_sales
    }