from decimal import Decimal
from datetime import date

from sqlalchemy import func

from database import SessionLocal

# Import core models first to register the users table
from models import Product, FinishedGoodsLedger

# Import sales models
from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesInvoice,
    Dispatch,
    SalesAuditLog
)


# ==========================================
# DISTRIBUTOR B DISPATCH DETAILS
# ==========================================

ORDER_NUMBER = "SO-2026-002"
INVOICE_NUMBER = "INV-2026-002"
DISPATCH_NUMBER = "DSP-2026-002"

PRODUCT_SKU = "FG-MUR-200"


# ==========================================
# DISPATCH DISTRIBUTOR B ORDER
# ==========================================

def dispatch_distributor_order():

    db = SessionLocal()

    try:

        # STEP 1: Find and lock the sales order
        order = (
            db.query(SalesOrder)
            .filter(
                SalesOrder.order_number == ORDER_NUMBER
            )
            .with_for_update()
            .first()
        )

        if order is None:
            raise Exception("Distributor B order not found!")

        if order.status != "PARTIALLY_APPROVED":
            raise Exception(
                f"Order cannot be dispatched. "
                f"Current status: {order.status}"
            )

        # STEP 2: Prevent duplicate dispatch
        existing_dispatch = (
            db.query(Dispatch)
            .filter(
                Dispatch.dispatch_number == DISPATCH_NUMBER
            )
            .first()
        )

        if existing_dispatch:
            raise Exception(
                f"Dispatch {DISPATCH_NUMBER} already exists!"
            )

        # STEP 3: Find and verify invoice
        invoice = (
            db.query(SalesInvoice)
            .filter(
                SalesInvoice.invoice_number == INVOICE_NUMBER,
                SalesInvoice.sales_order_id == order.id
            )
            .with_for_update()
            .first()
        )

        if invoice is None:
            raise Exception("Distributor B invoice not found!")

        if invoice.status != "POSTED":
            raise Exception("Invoice is not posted!")

        # STEP 4: Find order items
        order_items = (
            db.query(SalesOrderItem)
            .filter(
                SalesOrderItem.sales_order_id == order.id
            )
            .all()
        )

        if not order_items:
            raise Exception("No order items found!")

        # STEP 5: Validate approved quantity
        total_approved = Decimal("0.000")

        for item in order_items:

            approved_quantity = Decimal(
                str(item.approved_quantity)
            )

            if approved_quantity < 0:
                raise Exception("Invalid approved quantity!")

            total_approved += approved_quantity

        if total_approved <= 0:
            raise Exception("No approved quantity available!")

        # STEP 6: Lock product
        product = (
            db.query(Product)
            .filter(
                Product.sku == PRODUCT_SKU
            )
            .with_for_update()
            .first()
        )

        if product is None:
            raise Exception("Product not found!")

        # STEP 7: Calculate available finished goods stock
        current_stock = (
            db.query(
                func.coalesce(
                    func.sum(
                        FinishedGoodsLedger.quantity_in
                        - FinishedGoodsLedger.quantity_out
                    ),
                    0
                )
            )
            .filter(
                FinishedGoodsLedger.product_id == product.id
            )
            .scalar()
        )

        current_stock = Decimal(str(current_stock))

        # STEP 8: Validate inventory
        if current_stock < total_approved:
            raise Exception(
                f"Insufficient stock! Available: {current_stock}, "
                f"Required: {total_approved}"
            )

        # STEP 9: Create dispatch record
        dispatch = Dispatch(
            dispatch_number=DISPATCH_NUMBER,
            sales_order_id=order.id,
            invoice_id=invoice.id,
            dispatch_date=date.today(),
            dispatched_quantity=total_approved,
            status="DISPATCHED"
        )

        db.add(dispatch)

        # STEP 10: Update finished goods ledger
        ledger_entry = FinishedGoodsLedger(
            product_id=product.id,
            production_run_id=None,
            transaction_type="SALES_DISPATCH",
            reference_number=DISPATCH_NUMBER,
            quantity_in=Decimal("0.000"),
            quantity_out=total_approved
        )

        db.add(ledger_entry)

        # STEP 11: Update order status
        ordered_quantity = Decimal(str(order.total_quantity))

        if total_approved < ordered_quantity:
            order.status = "PARTIALLY_DISPATCHED"
        else:
            order.status = "DISPATCHED"

        # STEP 12: Create audit log
        shortage_quantity = ordered_quantity - total_approved

        audit_log = SalesAuditLog(
            sales_order_id=order.id,
            action="ORDER_PARTIALLY_DISPATCHED",
            performed_by=None,
            remarks=(
                f"Dispatch: {DISPATCH_NUMBER}; "
                f"Dispatched: {total_approved} packets; "
                f"Backordered: {shortage_quantity} packets."
            )
        )

        db.add(audit_log)

        # STEP 13: Commit all changes together
        db.commit()

        # STEP 14: Calculate closing stock
        closing_stock = current_stock - total_approved

        # STEP 15: Display dispatch summary
        print("\n========================================")
        print(" DISTRIBUTOR B DISPATCH SUCCESSFUL!")
        print("========================================")

        print("Order Number        :", ORDER_NUMBER)
        print("Invoice Number      :", INVOICE_NUMBER)
        print("Dispatch Number     :", DISPATCH_NUMBER)
        print("Product             :", product.product_name)

        print("----------------------------------------")

        print("Ordered Quantity    :", ordered_quantity)
        print("Approved Quantity   :", total_approved)
        print("Dispatched Quantity :", total_approved)
        print("Backordered Quantity:", shortage_quantity)

        print("----------------------------------------")

        print("Opening Stock       :", current_stock)
        print("Stock Dispatched    :", total_approved)
        print("Closing Stock       :", closing_stock)

        print("----------------------------------------")

        print("Order Status        :", order.status)
        print("Invoice Status      :", invoice.status)
        print("Audit Log           : CREATED")
        print("Inventory Ledger    : UPDATED")

        print("========================================")

    except Exception as error:

        db.rollback()

        print("\nDISPATCH FAILED!")
        print("Reason:", error)

    finally:

        db.close()


# ==========================================
# MAIN EXECUTION
# ==========================================

if __name__ == "__main__":
    dispatch_distributor_order()