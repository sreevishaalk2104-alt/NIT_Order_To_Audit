from decimal import Decimal

from database import SessionLocal
from models import Customer, Product, FinishedGoodsLedger
from sales_models import SalesOrder, SalesOrderItem


ORDER_NUMBER = "SO-2026-001"
CUSTOMER_NAME = "Retailer A"
PRODUCT_SKU = "FG-MUR-200"

ORDER_QUANTITY = Decimal("150")
UNIT_PRICE = Decimal("50.00")


def create_sales_order():

    db = SessionLocal()

    try:
        # 1. Check whether the order already exists
        existing_order = db.query(SalesOrder).filter(
            SalesOrder.order_number == ORDER_NUMBER
        ).first()

        if existing_order:
            print(f"Order {ORDER_NUMBER} already exists.")
            return

        # 2. Find the customer
        customer = db.query(Customer).filter(
            Customer.customer_name == CUSTOMER_NAME
        ).first()

        if not customer:
            raise ValueError("Retailer A not found. Run seed_customers.py first.")

        # 3. Find the product
        product = db.query(Product).filter(
            Product.sku == PRODUCT_SKU
        ).first()

        if not product:
            raise ValueError("Murukku product not found.")

        # 4. Calculate current finished goods stock
        stock_result = db.query(
            FinishedGoodsLedger
        ).filter(
            FinishedGoodsLedger.product_id == product.id
        ).all()

        current_stock = sum(
            (entry.quantity_in or Decimal("0")) -
            (entry.quantity_out or Decimal("0"))
            for entry in stock_result
        )

        print(f"Available finished goods: {current_stock} packets")

        # 5. Check stock availability
        if current_stock < ORDER_QUANTITY:
            raise ValueError("Insufficient finished goods stock for this order.")

        # 6. Calculate order subtotal
        subtotal = ORDER_QUANTITY * UNIT_PRICE

        # 7. Create sales order
        sales_order = SalesOrder(
            order_number=ORDER_NUMBER,
            customer_id=customer.id,
            order_date=__import__("datetime").date.today(),
            status="PENDING",
            total_quantity=ORDER_QUANTITY,
            subtotal=subtotal
        )

        db.add(sales_order)
        db.flush()

        # 8. Create sales order item
        order_item = SalesOrderItem(
            sales_order_id=sales_order.id,
            product_id=product.id,
            ordered_quantity=ORDER_QUANTITY,
            approved_quantity=Decimal("0"),
            unit_price=UNIT_PRICE,
            line_total=subtotal
        )

        db.add(order_item)

        # 9. Save everything
        db.commit()

        print("\nSales Order Created Successfully!")
        print("--------------------------------")
        print("Order Number:", ORDER_NUMBER)
        print("Customer:", CUSTOMER_NAME)
        print("Product:", product.product_name)
        print("Quantity:", ORDER_QUANTITY)
        print("Unit Price: ₹", UNIT_PRICE)
        print("Subtotal: ₹", subtotal)
        print("Status: PENDING")
        print("--------------------------------")
        print("Stock has NOT been deducted.")
        print("Waiting for admin approval.")

    except Exception as error:
        db.rollback()
        print("Sales Order Creation Failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_sales_order()