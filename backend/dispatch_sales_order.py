from decimal import Decimal
from datetime import date

from database import SessionLocal
from models import FinishedGoodsLedger
from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesInvoice,
    Dispatch,
    SalesAuditLog
)


ORDER_NUMBER = "SO-2026-001"
DISPATCH_NUMBER = "DSP-2026-001"


def dispatch_sales_order():

    db = SessionLocal()

    try:
        # 1. Find and lock the sales order
        order = db.query(SalesOrder).filter(
            SalesOrder.order_number == ORDER_NUMBER
        ).with_for_update().first()

        if not order:
            raise ValueError("Sales order not found.")

        if order.status != "APPROVED":
            raise ValueError(
                f"Order must be APPROVED before dispatch. "
                f"Current status: {order.status}"
            )

        # 2. Prevent duplicate dispatch
        existing_dispatch = db.query(Dispatch).filter(
            Dispatch.dispatch_number == DISPATCH_NUMBER
        ).first()

        if existing_dispatch:
            raise ValueError("This dispatch number already exists.")

        previous_dispatch = db.query(Dispatch).filter(
            Dispatch.sales_order_id == order.id
        ).first()

        if previous_dispatch:
            raise ValueError(
                "This order already has a dispatch record."
            )

        # 3. Find the posted invoice
        invoice = db.query(SalesInvoice).filter(
            SalesInvoice.sales_order_id == order.id,
            SalesInvoice.status == "POSTED"
        ).first()

        if not invoice:
            raise ValueError(
                "A posted invoice is required before dispatch."
            )

        # 4. Retrieve approved order items
        order_items = db.query(SalesOrderItem).filter(
            SalesOrderItem.sales_order_id == order.id
        ).all()

        if not order_items:
            raise ValueError("No sales order items found.")

        total_dispatch_quantity = Decimal("0")

        # 5. Validate stock for every approved item
        for item in order_items:

            dispatch_quantity = item.approved_quantity or Decimal("0")

            if dispatch_quantity <= 0:
                continue

            ledger_entries = db.query(
                FinishedGoodsLedger
            ).filter(
                FinishedGoodsLedger.product_id == item.product_id
            ).with_for_update().all()

            available_stock = sum(
                (entry.quantity_in or Decimal("0")) -
                (entry.quantity_out or Decimal("0"))
                for entry in ledger_entries
            )

            print(f"\nProduct ID: {item.product_id}")
            print(f"Available Stock: {available_stock}")
            print(f"Dispatch Quantity: {dispatch_quantity}")

            if available_stock < dispatch_quantity:
                raise ValueError(
                    f"Insufficient stock for product ID {item.product_id}."
                )

            total_dispatch_quantity += dispatch_quantity

        if total_dispatch_quantity <= 0:
            raise ValueError("No approved quantity available for dispatch.")

        # 6. Create dispatch record
        dispatch = Dispatch(
            dispatch_number=DISPATCH_NUMBER,
            sales_order_id=order.id,
            invoice_id=invoice.id,
            dispatch_date=date.today(),
            dispatched_quantity=total_dispatch_quantity,
            status="DISPATCHED"
        )

        db.add(dispatch)
        db.flush()

        # 7. Reduce finished goods stock through ledger entries
        for item in order_items:

            dispatch_quantity = item.approved_quantity or Decimal("0")

            if dispatch_quantity <= 0:
                continue

            stock_issue = FinishedGoodsLedger(
                product_id=item.product_id,
                production_run_id=None,
                transaction_type="SALES_DISPATCH",
                reference_number=DISPATCH_NUMBER,
                quantity_in=Decimal("0"),
                quantity_out=dispatch_quantity
            )

            db.add(stock_issue)

        # 8. Update sales order status
        order.status = "DISPATCHED"

        # 9. Record audit activity
        audit_log = SalesAuditLog(
            sales_order_id=order.id,
            action="ORDER_DISPATCHED",
            performed_by=None,
            remarks=(
                f"Dispatch {DISPATCH_NUMBER} completed. "
                f"Quantity: {total_dispatch_quantity} packets."
            )
        )

        db.add(audit_log)

        # 10. Commit all changes together
        db.commit()

        print("\n================================")
        print("DISPATCH COMPLETED SUCCESSFULLY")
        print("================================")
        print("Order Number:", ORDER_NUMBER)
        print("Invoice Number:", invoice.invoice_number)
        print("Dispatch Number:", DISPATCH_NUMBER)
        print("Dispatched Quantity:", total_dispatch_quantity)
        print("Order Status:", order.status)
        print("Stock Ledger: Updated")
        print("Audit Log: Created")
        print("================================")

    except Exception as error:
        db.rollback()
        print("\nDispatch Failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    dispatch_sales_order()