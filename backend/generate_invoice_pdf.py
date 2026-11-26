import os
from pathlib import Path
from decimal import Decimal
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from database import SessionLocal
from models import Customer, Product
from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesInvoice
)


# ==========================================
# COMPANY CONFIGURATION
# ==========================================

COMPANY_NAME = "Demo Food Manufacturing Company"
COMPANY_ADDRESS = "Tamil Nadu, India"
COMPANY_GSTIN = "GSTIN: To be configured"
COMPANY_STATE = "Tamil Nadu"

OUTPUT_FOLDER = (
    Path(__file__).resolve().parent / "generated_invoices"
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def format_money(value):
    return f"{Decimal(str(value or 0)):,.2f}"


# ==========================================
# GENERATE INVOICE PDF
# ==========================================

def generate_invoice_pdf(invoice_number):

    db = SessionLocal()

    try:

        # 1. Retrieve invoice
        invoice = db.query(SalesInvoice).filter(
            SalesInvoice.invoice_number == invoice_number
        ).first()

        if not invoice:
            raise ValueError("Invoice not found.")

        if invoice.status != "POSTED":
            raise ValueError("Only posted invoices can generate PDFs.")

        # 2. Retrieve associated order
        order = db.query(SalesOrder).filter(
            SalesOrder.id == invoice.sales_order_id
        ).first()

        if not order:
            raise ValueError("Associated sales order not found.")

        # 3. Retrieve customer
        customer = db.query(Customer).filter(
            Customer.id == order.customer_id
        ).first()

        if not customer:
            raise ValueError("Customer not found.")

        # 4. Retrieve order items
        order_items = db.query(SalesOrderItem).filter(
            SalesOrderItem.sales_order_id == order.id
        ).all()

        if not order_items:
            raise ValueError("Invoice items not found.")

        # 5. Create output folder
        OUTPUT_FOLDER.mkdir(parents=True, exist_ok=True)

        pdf_path = OUTPUT_FOLDER / f"{invoice_number}.pdf"

        # 6. Configure PDF
        document = SimpleDocTemplate(
            str(pdf_path),
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=18 * mm,
            bottomMargin=18 * mm
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "InvoiceTitle",
            parent=styles["Title"],
            fontSize=20,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#17365D"),
            spaceAfter=8
        )

        heading_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Heading2"],
            fontSize=11,
            textColor=colors.HexColor("#17365D"),
            spaceAfter=5
        )

        normal_style = styles["BodyText"]

        story = []

        # ======================================
        # 7. COMPANY DETAILS
        # ======================================

        story.append(
            Paragraph("TAX INVOICE", title_style)
        )

        story.append(
            Paragraph(
                f"<b>{escape(COMPANY_NAME)}</b>",
                ParagraphStyle(
                    "Company",
                    parent=normal_style,
                    alignment=TA_CENTER,
                    fontSize=13
                )
            )
        )

        story.append(
            Paragraph(
                escape(COMPANY_ADDRESS),
                ParagraphStyle(
                    "Address",
                    parent=normal_style,
                    alignment=TA_CENTER
                )
            )
        )

        story.append(
            Paragraph(
                escape(COMPANY_GSTIN),
                ParagraphStyle(
                    "GSTIN",
                    parent=normal_style,
                    alignment=TA_CENTER
                )
            )
        )

        story.append(Spacer(1, 12))

        # ======================================
        # 8. INVOICE DETAILS
        # ======================================

        details_data = [
            [
                Paragraph("<b>Invoice Number</b>", normal_style),
                escape(invoice.invoice_number),
                Paragraph("<b>Invoice Date</b>", normal_style),
                invoice.invoice_date.strftime("%d-%m-%Y")
            ],
            [
                Paragraph("<b>Order Number</b>", normal_style),
                escape(order.order_number),
                Paragraph("<b>Place of Supply</b>", normal_style),
                escape(customer.state or "Not provided")
            ],
            [
                Paragraph("<b>Customer</b>", normal_style),
                escape(customer.customer_name),
                Paragraph("<b>Customer Type</b>", normal_style),
                escape(customer.customer_type or "N/A")
            ],
            [
                Paragraph("<b>Customer Address</b>", normal_style),
                escape(customer.address or "Not provided"),
                Paragraph("<b>Customer GSTIN</b>", normal_style),
                escape(customer.gst_number or "Not provided")
            ]
        ]

        details_table = Table(
            details_data,
            colWidths=[
                30 * mm,
                55 * mm,
                32 * mm,
                55 * mm
            ]
        )

        details_table.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EAF0F8")),
            ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#EAF0F8")),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8)
        ]))

        story.append(details_table)
        story.append(Spacer(1, 18))

        # ======================================
        # 9. PRODUCT DETAILS
        # ======================================

        story.append(
            Paragraph("Product Details", heading_style)
        )

        product_data = [[
            "S.No",
            "Description",
            "HSN",
            "Quantity",
            "Rate (Rs.)",
            "Taxable Value (Rs.)"
        ]]

        serial_number = 1

        for item in order_items:

            if item.approved_quantity <= 0:
                continue

            product = db.query(Product).filter(
                Product.id == item.product_id
            ).first()

            if not product:
                raise ValueError("Product details missing.")

            product_data.append([
                str(serial_number),
                escape(product.product_name),
                "Not provided",
                str(item.approved_quantity),
                format_money(item.unit_price),
                format_money(
                    item.approved_quantity * item.unit_price
                )
            ])

            serial_number += 1

        product_table = Table(
            product_data,
            colWidths=[
                12 * mm,
                42 * mm,
                22 * mm,
                25 * mm,
                28 * mm,
                43 * mm
            ],
            repeatRows=1
        )

        product_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17365D")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("ALIGN", (4, 1), (-1, -1), "RIGHT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 9)
        ]))

        story.append(product_table)
        story.append(Spacer(1, 18))

        # ======================================
        # 10. GST SUMMARY
        # ======================================

        story.append(
            Paragraph("Tax Summary", heading_style)
        )

        tax_data = [
            ["Description", "Amount (Rs.)"],
            ["Taxable Amount", format_money(invoice.taxable_amount)],
            ["CGST", format_money(invoice.cgst_amount)],
            ["SGST", format_money(invoice.sgst_amount)],
            ["IGST", format_money(invoice.igst_amount)],
            ["GRAND TOTAL", format_money(invoice.total_amount)]
        ]

        tax_table = Table(
            tax_data,
            colWidths=[85 * mm, 45 * mm],
            hAlign="RIGHT"
        )

        tax_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17365D")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ALIGN", (1, 0), (1, -1), "RIGHT"),
            ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
            ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#EAF0F8")),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8)
        ]))

        story.append(tax_table)
        story.append(Spacer(1, 25))

        # ======================================
        # 11. FOOTER
        # ======================================

        story.append(
            Paragraph(
                "<b>Declaration:</b> This invoice is generated "
                "electronically by the Order-to-Audit System.",
                normal_style
            )
        )

        story.append(Spacer(1, 20))

        story.append(
            Paragraph(
                "Authorized Signatory",
                ParagraphStyle(
                    "Signatory",
                    parent=normal_style,
                    alignment=TA_RIGHT
                )
            )
        )

        # ======================================
        # 12. GENERATE PDF
        # ======================================

        document.build(story)

        print("\n================================")
        print("INVOICE PDF GENERATED SUCCESSFULLY")
        print("================================")
        print("Invoice:", invoice_number)
        print("Customer:", customer.customer_name)
        print("Invoice Total: Rs.", format_money(invoice.total_amount))
        print("PDF Location:", pdf_path)
        print("================================")

        return str(pdf_path)

    finally:
        db.close()


# ==========================================
# STANDALONE EXECUTION
# ==========================================

if __name__ == "__main__":

    generate_invoice_pdf("INV-2026-001")