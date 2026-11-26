from decimal import Decimal, ROUND_HALF_UP
from datetime import date

from database import SessionLocal
from models import Customer, Product
from sales_models import SalesOrder, SalesInvoice


ORDER_NUMBER = "SO-2026-001"
INVOICE_NUMBER = "INV-2026-001"

COMPANY_STATE = "Tamil Nadu"

GST_RATE = Decimal("5.00")
TAX_DIVISOR = Decimal("100")
TWO = Decimal("2")


def money(value):
    return value.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def generate_invoice():

    db = SessionLocal()

    try:
        # 1. Check for an existing invoice
        existing_invoice = db.query(SalesInvoice).filter(
            SalesInvoice.invoice_number == INVOICE_NUMBER
        ).first()

        if existing_invoice:
            print("Invoice already exists:", INVOICE_NUMBER)
            return

        # 2. Find the approved sales order
        order = db.query(SalesOrder).filter(
            SalesOrder.order_number == ORDER_NUMBER
        ).with_for_update().first()

        if not order:
            raise ValueError("Sales order not found.")

        if order.status != "APPROVED":
            raise ValueError("Only approved orders can be invoiced.")

        # 3. Find customer
        customer = db.query(Customer).filter(
            Customer.id == order.customer_id
        ).first()

        if not customer:
            raise ValueError("Customer not found.")

        # 4. Find product and verify GST rate
        from sales_models import SalesOrderItem

        order_items = db.query(SalesOrderItem).filter(
            SalesOrderItem.sales_order_id == order.id
        ).all()

        if not order_items:
            raise ValueError("No order items found.")

        taxable_amount = Decimal("0.00")

        for item in order_items:

            if item.approved_quantity <= 0:
                continue

            product = db.query(Product).filter(
                Product.id == item.product_id
            ).first()

            if not product:
                raise ValueError("Product not found.")

            if Decimal(str(product.gst_rate)) != GST_RATE:
                raise ValueError(
                    f"Unexpected GST rate for {product.product_name}."
                )

            taxable_amount += (
                item.approved_quantity * item.unit_price
            )

        taxable_amount = money(taxable_amount)

        if taxable_amount <= 0:
            raise ValueError("No approved quantity available for invoicing.")

        # 5. Calculate GST based on customer state
        if customer.state.strip().lower() == COMPANY_STATE.lower():

            cgst = money(
                taxable_amount * GST_RATE / TAX_DIVISOR / TWO
            )

            sgst = money(
                taxable_amount * GST_RATE / TAX_DIVISOR / TWO
            )

            igst = Decimal("0.00")

        else:

            cgst = Decimal("0.00")
            sgst = Decimal("0.00")

            igst = money(
                taxable_amount * GST_RATE / TAX_DIVISOR
            )

        # 6. Calculate invoice total
        total_amount = money(
            taxable_amount + cgst + sgst + igst
        )

        # 7. Create invoice
        invoice = SalesInvoice(
            invoice_number=INVOICE_NUMBER,
            sales_order_id=order.id,
            invoice_date=date.today(),
            taxable_amount=taxable_amount,
            cgst_amount=cgst,
            sgst_amount=sgst,
            igst_amount=igst,
            total_amount=total_amount,
            status="POSTED"
        )

        db.add(invoice)
        db.commit()

        print("\n================================")
        print("GST INVOICE GENERATED SUCCESSFULLY")
        print("================================")
        print("Invoice Number:", INVOICE_NUMBER)
        print("Order Number:", ORDER_NUMBER)
        print("Customer:", customer.customer_name)
        print("--------------------------------")
        print("Taxable Amount: ₹", taxable_amount)
        print("CGST: ₹", cgst)
        print("SGST: ₹", sgst)
        print("IGST: ₹", igst)
        print("--------------------------------")
        print("Invoice Total: ₹", total_amount)
        print("Invoice Status: POSTED")
        print("================================")

    except Exception as error:
        db.rollback()
        print("\nInvoice Generation Failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    generate_invoice()