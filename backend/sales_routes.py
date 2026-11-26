from datetime import date
from decimal import Decimal, ROUND_HALF_UP

import models

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Customer, Product, FinishedGoodsLedger

from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesAuditLog
)

from auth import get_current_user, require_roles


router = APIRouter(
    prefix="/sales",
    tags=["Sales Management"]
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
# REQUEST SCHEMAS
# ==========================================

class SalesOrderItemCreate(BaseModel):
    product_id: int
    quantity: Decimal = Field(gt=0)


class SalesOrderCreate(BaseModel):
    order_number: str = Field(min_length=3, max_length=100)
    customer_id: int
    order_date: date
    items: list[SalesOrderItemCreate] = Field(min_length=1)


# ==========================================
# CREATE SALES ORDER
# ==========================================

@router.post("/orders", status_code=status.HTTP_201_CREATED)
def create_sales_order(
    data: SalesOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "SALESMAN"))
):

    try:

        existing_order = db.query(SalesOrder).filter(
            SalesOrder.order_number == data.order_number
        ).first()

        if existing_order:
            raise HTTPException(
                status_code=409,
                detail="Sales order number already exists"
            )

        customer = db.query(Customer).filter(
            Customer.id == data.customer_id
        ).first()

        if not customer:
            raise HTTPException(
                status_code=404,
                detail="Customer not found"
            )

        total_quantity = Decimal("0.000")
        subtotal = Decimal("0.00")

        order_items = []

        for item in data.items:

            product = db.query(Product).filter(
                Product.id == item.product_id
            ).first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail=f"Product ID {item.product_id} not found"
                )

            quantity = Decimal(str(item.quantity))
            unit_price = Decimal(str(product.selling_price))

            line_total = (
                quantity * unit_price
            ).quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            )

            total_quantity += quantity
            subtotal += line_total

            order_items.append({
                "product_id": product.id,
                "ordered_quantity": quantity,
                "unit_price": unit_price,
                "line_total": line_total
            })

        sales_order = SalesOrder(
            order_number=data.order_number,
            customer_id=data.customer_id,
            order_date=data.order_date,
            status="PENDING",
            total_quantity=total_quantity,
            subtotal=subtotal
        )

        db.add(sales_order)
        db.flush()

        for item in order_items:

            db.add(
                SalesOrderItem(
                    sales_order_id=sales_order.id,
                    product_id=item["product_id"],
                    ordered_quantity=item["ordered_quantity"],
                    approved_quantity=Decimal("0"),
                    unit_price=item["unit_price"],
                    line_total=item["line_total"]
                )
            )

        db.add(
            SalesAuditLog(
                sales_order_id=sales_order.id,
                action="ORDER_CREATED",
                performed_by=current_user.id,
                remarks="Sales order created successfully"
            )
        )

        db.commit()
        db.refresh(sales_order)

        return {
            "message": "Sales order created successfully",
            "order_id": sales_order.id,
            "order_number": sales_order.order_number,
            "customer_id": sales_order.customer_id,
            "order_date": str(sales_order.order_date),
            "status": sales_order.status,
            "total_quantity": str(sales_order.total_quantity),
            "subtotal": str(sales_order.subtotal)
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create sales order"
        )


# ==========================================
# VIEW ALL SALES ORDERS
# ==========================================

@router.get("/orders")
def get_sales_orders(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    orders = db.query(SalesOrder).order_by(
        SalesOrder.id.desc()
    ).all()

    return {
        "total_orders": len(orders),
        "orders": [
            {
                "id": order.id,
                "order_number": order.order_number,
                "customer_id": order.customer_id,
                "order_date": str(order.order_date),
                "status": order.status,
                "total_quantity": str(order.total_quantity),
                "subtotal": str(order.subtotal)
            }
            for order in orders
        ]
    }


# ==========================================
# VIEW PENDING SALES ORDERS
# IMPORTANT: KEEP BEFORE /{order_id}
# ==========================================

@router.get("/orders/pending")
def get_pending_orders(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):

    orders = db.query(SalesOrder).filter(
        SalesOrder.status == "PENDING"
    ).order_by(
        SalesOrder.id.asc()
    ).all()

    return {
        "total_pending_orders": len(orders),
        "orders": [
            {
                "id": order.id,
                "order_number": order.order_number,
                "customer_id": order.customer_id,
                "order_date": str(order.order_date),
                "total_quantity": str(order.total_quantity),
                "subtotal": str(order.subtotal)
            }
            for order in orders
        ]
    }


# ==========================================
# VIEW INDIVIDUAL SALES ORDER DETAILS
# ==========================================

@router.get("/orders/{order_id}")
def get_sales_order_details(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    order = db.query(SalesOrder).filter(
        SalesOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Sales order not found"
        )

    items = db.query(SalesOrderItem).filter(
        SalesOrderItem.sales_order_id == order.id
    ).all()

    return {
        "order_number": order.order_number,
        "customer_id": order.customer_id,
        "order_date": str(order.order_date),
        "status": order.status,
        "total_quantity": str(order.total_quantity),
        "subtotal": str(order.subtotal),
        "items": [
            {
                "product_id": item.product_id,
                "ordered_quantity": str(item.ordered_quantity),
                "approved_quantity": str(item.approved_quantity),
                "unit_price": str(item.unit_price),
                "line_total": str(item.line_total)
            }
            for item in items
        ]
    }


# ==========================================
# ADMIN APPROVES SALES ORDER
# ==========================================

@router.post("/orders/{order_id}/approve")
def approve_sales_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):

    try:

        order = db.query(SalesOrder).filter(
            SalesOrder.id == order_id
        ).with_for_update().first()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Sales order not found"
            )

        if order.status != "PENDING":
            raise HTTPException(
                status_code=409,
                detail=f"Order cannot be approved. Current status: {order.status}"
            )

        items = db.query(SalesOrderItem).filter(
            SalesOrderItem.sales_order_id == order.id
        ).all()

        if not items:
            raise HTTPException(
                status_code=400,
                detail="Sales order has no items"
            )

        available_stock = {}

        approval_results = []

        total_ordered = Decimal("0")
        total_approved = Decimal("0")

        for item in items:

            product_id = item.product_id

            if product_id not in available_stock:

                stock = db.query(
                    func.coalesce(
                        func.sum(FinishedGoodsLedger.quantity_in),
                        0
                    ) -
                    func.coalesce(
                        func.sum(FinishedGoodsLedger.quantity_out),
                        0
                    )
                ).filter(
                    FinishedGoodsLedger.product_id == product_id
                ).scalar()

                available_stock[product_id] = Decimal(
                    str(stock or 0)
                )

            requested = Decimal(str(item.ordered_quantity))
            available = available_stock[product_id]

            approved = min(requested, available)
            shortage = requested - approved

            item.approved_quantity = approved

            available_stock[product_id] -= approved

            product = db.query(Product).filter(
                Product.id == product_id
            ).first()

            if shortage == 0:
                approval_status = "APPROVED"
            elif approved > 0:
                approval_status = "PARTIALLY_APPROVED"
            else:
                approval_status = "OUT_OF_STOCK"

            approval_results.append({
                "product_id": product_id,
                "product_name": (
                    product.product_name if product else "Unknown"
                ),
                "ordered_quantity": str(requested),
                "approved_quantity": str(approved),
                "shortage_quantity": str(shortage),
                "approval_status": approval_status
            })

            total_ordered += requested
            total_approved += approved

        if total_approved == total_ordered:
            order.status = "APPROVED"

        elif total_approved > 0:
            order.status = "PARTIALLY_APPROVED"

        else:
            order.status = "REJECTED"

        # Record the actual outcome in the audit trail.
        if order.status == "APPROVED":
            audit_action = "ORDER_APPROVED"
        elif order.status == "PARTIALLY_APPROVED":
            audit_action = "ORDER_PARTIALLY_APPROVED"
        else:
            audit_action = "ORDER_REJECTED"

        db.add(
            SalesAuditLog(
                sales_order_id=order.id,
                action=audit_action,
                performed_by=current_user.id,
                remarks=(
                    f"Ordered: {total_ordered}; "
                    f"Approved: {total_approved}; "
                    f"Backordered: {total_ordered - total_approved}; "
                    f"Status: {order.status}"
                )
            )
        )

        db.commit()

        return {
            "message": "Sales order approval completed",
            "order_number": order.order_number,
            "order_status": order.status,
            "total_ordered_quantity": str(total_ordered),
            "total_approved_quantity": str(total_approved),
            "total_backorder_quantity": str(
                total_ordered - total_approved
            ),
            "items": approval_results
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to approve sales order"
        )