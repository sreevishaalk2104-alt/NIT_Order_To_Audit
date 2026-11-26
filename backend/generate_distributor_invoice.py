from decimal import Decimal, ROUND_HALF_UP
from datetime import date

from database import SessionLocal

from models import Customer, Product
from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesInvoice
)


# ==========================================
# INVOICE CONFIGURATION
# ==========================================

ORDER_NUMBER = "SO-2026-002"
INVOICE_NUMBER = "INV-2026-002"

COMPANY_STATE = "Tamil Nadu"
GST_RATE = Decimal("5.00")


# ==========================================
# MONEY ROUNDING
# ==========================================

def money(value):
    return Decimal(value).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


# ==========================================
# GENERATE DISTRIBUTOR B INVOICE
# ==========================================

def generate_distributor_invoice():

    db = SessionLocal()

    try:

        # STEP 1: Find and lock the order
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
                f"Order is not partially approved. "
                f"Current status: {order.status}"
            )

        # STEP 2: Prevent duplicate invoice
        existing_invoice = (
            db.query(SalesInvoice)
            .filter(
                SalesInvoice.invoice_number == INVOICE_NUMBER
            )
            .first()
        )

        if existing_invoice:
            print("Invoice already exists!")
            print("Invoice Number:", INVOICE_NUMBER)
            print("Invoice Amount: Rs.", existing_invoice.total_amount)
            return

        # STEP 3: Find customer
        customer = (
            db.query(Customer)
            .filter(Customer.id == order.customer_id)
            .first()
        )

        if customer is None:
            raise Exception("Customer not found!")

        # STEP 4: Find approved order items
        order_items = (
            db.query(SalesOrderItem)
            .filter(
                SalesOrderItem.sales_order_id == order.id
            )
            .all()
        )

        if not order_items:
            raise Exception("No order items found!")

        taxable_amount = Decimal("0.00")
        approved_quantity_total = Decimal("0.000")

        for item in order_items:

            approved_quantity = Decimal(
                str(item.approved_quantity)
            )

            if approved_quantity <= 0:
                continue

            line_total = money(
                approved_quantity * Decimal(str(item.unit_price))
            )

            taxable_amount += line_total
            approved_quantity_total += approved_quantity

        if approved_quantity_total <= 0:
            raise Exception("No approved quantity available to invoice!")

        taxable_amount = money(taxable_amount)

        # STEP 5: Determine GST type
        if customer.state.strip().lower() == COMPANY_STATE.lower():

            cgst_amount = money(
                taxable_amount * GST_RATE / Decimal("200")
            )

            sgst_amount = money(
                taxable_amount * GST_RATE / Decimal("200")
            )

            igst_amount = Decimal("0.00")

            gst_type = "CGST + SGST"

        else:

            cgst_amount = Decimal("0.00")
            sgst_amount = Decimal("0.00")

            igst_amount = money(
                taxable_amount * GST_RATE / Decimal("100")
            )

            gst_type = "IGST"

        # STEP 6: Calculate invoice total
        total_amount = money(
            taxable_amount
            + cgst_amount
            + sgst_amount
            + igst_amount
        )

        # STEP 7: Create invoice
        invoice = SalesInvoice(
            invoice_number=INVOICE_NUMBER,
            sales_order_id=order.id,
            invoice_date=date.today(),
            taxable_amount=taxable_amount,
            cgst_amount=cgst_amount,
            sgst_amount=sgst_amount,
            igst_amount=igst_amount,
            total_amount=total_amount,
            status="POSTED"
        )

        db.add(invoice)

        # STEP 8: Commit invoice
        db.commit()

        # STEP 9: Display invoice summary
        print("\n========================================")
        print(" DISTRIBUTOR B GST INVOICE GENERATED!")
        print("========================================")

        print("Invoice Number       :", INVOICE_NUMBER)
        print("Order Number         :", ORDER_NUMBER)
        print("Customer             :", customer.customer_name)

        print("----------------------------------------")

        print("Company State        :", COMPANY_STATE)
        print("Customer State       :", customer.state)
        print("GST Type             :", gst_type)

        print("----------------------------------------")

        print("Ordered Quantity     :", order.total_quantity)
        print("Approved Quantity    :", approved_quantity_total)
        print(
            "Backordered Quantity:",
            Decimal(str(order.total_quantity)) - approved_quantity_total
        )

        print("----------------------------------------")

        print("Taxable Amount       : Rs.", taxable_amount)
        print("CGST                 : Rs.", cgst_amount)
        print("SGST                 : Rs.", sgst_amount)
        print("IGST                 : Rs.", igst_amount)

        print("----------------------------------------")

        print("TOTAL INVOICE VALUE  : Rs.", total_amount)
        print("Invoice Status       : POSTED")

        print("========================================")

    except Exception as error:

        db.rollback()

        print("\nINVOICE GENERATION FAILED!")
        print("Reason:", error)

    finally:

        db.close()


# ==========================================
# MAIN EXECUTION
# ==========================================

if __name__ == "__main__":
    generate_distributor_invoice()