from decimal import Decimal

from database import SessionLocal
from models import FinishedGoodsLedger
from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesAuditLog
)


ORDER_NUMBER = "SO-2026-001"


def approve_sales_order():

    db = SessionLocal()

    try:
        # 1. Find the sales order
        order = db.query(SalesOrder).filter(
            SalesOrder.order_number == ORDER_NUMBER
        ).with_for_update().first()

        if not order:
            raise ValueError("Sales order not found.")

        # 2. Check order status
        if order.status != "PENDING":
            raise ValueError(
                f"Order cannot be approved. Current status: {order.status}"
            )

        # 3. Retrieve order items
        order_items = db.query(SalesOrderItem).filter(
            SalesOrderItem.sales_order_id == order.id
        ).all()

        if not order_items:
            raise ValueError("No items found in this sales order.")

        # 4. Check available finished goods for every item
        for item in order_items:

            ledger_entries = db.query(FinishedGoodsLedger).filter(
                FinishedGoodsLedger.product_id == item.product_id
            ).all()

            available_stock = sum(
                (entry.quantity_in or Decimal("0")) -
                (entry.quantity_out or Decimal("0"))
                for entry in ledger_entries
            )

            requested_quantity = item.ordered_quantity

            print(f"\nProduct ID: {item.product_id}")
            print(f"Requested: {requested_quantity}")
            print(f"Available: {available_stock}")

            if available_stock < requested_quantity:
                raise ValueError(
                    f"Insufficient stock for product ID {item.product_id}."
                )

        # 5. Approve the requested quantities
        for item in order_items:
            item.approved_quantity = item.ordered_quantity

        order.status = "APPROVED"

        # 6. Create an audit log
        audit_log = SalesAuditLog(
            sales_order_id=order.id,
            action="ORDER_APPROVED",
            performed_by=None,
            remarks="Order approved after finished goods stock verification."
        )

        db.add(audit_log)

        # 7. Save changes
        db.commit()

        print("\n================================")
        print("SALES ORDER APPROVED SUCCESSFULLY")
        print("================================")
        print("Order Number:", order.order_number)
        print("Approved Quantity:", order.total_quantity)
        print("Order Status:", order.status)
        print("Audit Log: Created")
        print("Finished Goods Stock: Not Deducted")
        print("================================")

    except Exception as error:
        db.rollback()
        print("\nOrder Approval Failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    approve_sales_order()