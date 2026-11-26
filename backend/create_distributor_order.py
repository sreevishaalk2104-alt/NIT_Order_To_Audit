from decimal import Decimal
from datetime import date

from sqlalchemy import func

from database import SessionLocal

# Import core models first to register their tables
from models import Customer, Product, FinishedGoodsLedger

# Import sales models
from sales_models import SalesOrder, SalesOrderItem


# ==========================================
# DISTRIBUTOR B ORDER DETAILS
# ==========================================

ORDER_NUMBER = "SO-2026-002"
CUSTOMER_NAME = "Distributor B"
PRODUCT_SKU = "FG-MUR-200"

ORDERED_QUANTITY = Decimal("120")
UNIT_PRICE = Decimal("50.00")


# ==========================================
# CREATE DISTRIBUTOR B ORDER
# ==========================================

def create_distributor_order():

    db = SessionLocal()

    try:

        # STEP 1: Find Distributor B
        customer = (
            db.query(Customer)
            .filter(Customer.customer_name == CUSTOMER_NAME)
            .first()
        )

        if customer is None:
            raise Exception("Distributor B not found in customer master!")

        # STEP 2: Find Murukku product
        product = (
            db.query(Product)
            .filter(Product.sku == PRODUCT_SKU)
            .first()
        )

        if product is None:
            raise Exception("Product not found!")

        # STEP 3: Check for duplicate order
        existing_order = (
            db.query(SalesOrder)
            .filter(SalesOrder.order_number == ORDER_NUMBER)
            .first()
        )

        if existing_order:
            print("This sales order already exists!")
            print("Order Number:", ORDER_NUMBER)
            return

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

        # STEP 5: Calculate shortage
        available_quantity = min(
            ORDERED_QUANTITY,
            current_stock
        )

        shortage_quantity = (
            ORDERED_QUANTITY - available_quantity
        )

        # STEP 6: Calculate order amount
        subtotal = ORDERED_QUANTITY * UNIT_PRICE

        # STEP 7: Create sales order
        sales_order = SalesOrder(
            order_number=ORDER_NUMBER,
            customer_id=customer.id,
            order_date=date.today(),
            status="PENDING",
            total_quantity=ORDERED_QUANTITY,
            subtotal=subtotal
        )

        db.add(sales_order)
        db.flush()

        # STEP 8: Create sales order item
        order_item = SalesOrderItem(
            sales_order_id=sales_order.id,
            product_id=product.id,
            ordered_quantity=ORDERED_QUANTITY,
            approved_quantity=Decimal("0"),
            unit_price=UNIT_PRICE,
            line_total=subtotal
        )

        db.add(order_item)

        # STEP 9: Commit order
        db.commit()

        # STEP 10: Display order summary
        print("\n========================================")
        print("   DISTRIBUTOR B ORDER CREATED!")
        print("========================================")

        print("Order Number       :", ORDER_NUMBER)
        print("Customer           :", CUSTOMER_NAME)
        print("Product            :", product.product_name)

        print("----------------------------------------")

        print("Ordered Quantity   :", ORDERED_QUANTITY)
        print("Available Stock    :", current_stock)
        print("Quantity Available :", available_quantity)
        print("Shortage Quantity  :", shortage_quantity)

        print("----------------------------------------")

        print("Unit Price         : Rs.", UNIT_PRICE)
        print("Order Subtotal     : Rs.", subtotal)
        print("Order Status       :", "PENDING")

        print("----------------------------------------")

        if shortage_quantity > 0:
            print("STOCK ALERT: INSUFFICIENT STOCK!")
            print(
                f"Admin Review Required: "
                f"{shortage_quantity} packets are on backorder."
            )
        else:
            print("Stock is sufficient for this order.")

        print("----------------------------------------")
        print("Inventory Updated  : NO")
        print("Reason             : Order is not dispatched yet.")

        print("========================================")

    except Exception as error:

        db.rollback()

        print("\nORDER CREATION FAILED!")
        print("Reason:", error)

    finally:

        db.close()


# ==========================================
# MAIN EXECUTION
# ==========================================

if __name__ == "__main__":
    create_distributor_order()