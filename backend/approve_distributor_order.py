from decimal import Decimal

from sqlalchemy import func

from database import SessionLocal

# Import core models first.
# This registers the users table required by SalesAuditLog.
from models import Product, FinishedGoodsLedger

# Import sales models.
from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesAuditLog
)


# ==========================================
# DISTRIBUTOR B APPROVAL DETAILS
# ==========================================

ORDER_NUMBER = "SO-2026-002"
PRODUCT_SKU = "FG-MUR-200"


# ==========================================
# ADMIN PARTIAL APPROVAL
# ==========================================

def approve_distributor_order():

    db = SessionLocal()

    try:

        # STEP 1: Find and lock the sales order
        sales_order = (
            db.query(SalesOrder)
            .filter(
                SalesOrder.order_number == ORDER_NUMBER
            )
            .with_for_update()
            .first()
        )

        if sales_order is None:
            raise Exception("Sales order not found!")

        if sales_order.status != "PENDING":
            raise Exception(
                f"Order cannot be approved. Current status: "
                f"{sales_order.status}"
            )

        # STEP 2: Find the order item
        order_item = (
            db.query(SalesOrderItem)
            .filter(
                SalesOrderItem.sales_order_id == sales_order.id
            )
            .first()
        )

        if order_item is None:
            raise Exception("Sales order item not found!")

        # STEP 3: Find and lock the product
        product = (
            db.query(Product)
            .filter(
                Product.id == order_item.product_id,
                Product.sku == PRODUCT_SKU
            )
            .with_for_update()
            .first()
        )

        if product is None:
            raise Exception("Product not found!")

        # STEP 4: Calculate current finished goods stock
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
        ordered_quantity = Decimal(
            str(order_item.ordered_quantity)
        )

        # STEP 5: Calculate approvable quantity
        approved_quantity = min(
            ordered_quantity,
            max(current_stock, Decimal("0"))
        )

        shortage_quantity = (
            ordered_quantity - approved_quantity
        )

        if approved_quantity <= Decimal("0"):
            raise Exception(
                "No finished goods available for approval!"
            )

        # STEP 6: Update approved quantity
        order_item.approved_quantity = approved_quantity

        # STEP 7: Update order status
        if shortage_quantity > Decimal("0"):
            sales_order.status = "PARTIALLY_APPROVED"
        else:
            sales_order.status = "APPROVED"

        # STEP 8: Create audit log
        audit_log = SalesAuditLog(
            sales_order_id=sales_order.id,
            action="ORDER_PARTIALLY_APPROVED",
            performed_by=None,
            remarks=(
                f"Ordered: {ordered_quantity} packets; "
                f"Approved: {approved_quantity} packets; "
                f"Backordered: {shortage_quantity} packets."
            )
        )

        db.add(audit_log)

        # STEP 9: Commit approval and audit log together
        db.commit()

        # STEP 10: Display approval summary
        print("\n========================================")
        print("   ADMIN APPROVAL COMPLETED!")
        print("========================================")

        print("Order Number       :", ORDER_NUMBER)
        print("Product            :", product.product_name)

        print("----------------------------------------")

        print("Ordered Quantity   :", ordered_quantity)
        print("Available Stock    :", current_stock)
        print("Approved Quantity  :", approved_quantity)
        print("Backorder Quantity :", shortage_quantity)

        print("----------------------------------------")

        print("Order Status       :", sales_order.status)

        if shortage_quantity > Decimal("0"):
            print("\nSTOCK SHORTAGE ALERT!")
            print(
                f"{shortage_quantity} packets remain "
                "on backorder."
            )
        else:
            print("\nFull order approved successfully!")

        print("----------------------------------------")

        print("Inventory Deducted : NO")
        print("Reason             : Goods are not dispatched yet.")

        print("----------------------------------------")

        print("Audit Log          : CREATED")
        print("========================================")

    except Exception as error:

        db.rollback()

        print("\nADMIN APPROVAL FAILED!")
        print("Reason:", error)

    finally:

        db.close()


# ==========================================
# MAIN EXECUTION
# ==========================================

if __name__ == "__main__":
    approve_distributor_order()