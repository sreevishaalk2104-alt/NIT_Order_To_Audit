from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

import models

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Customer, Product

from sales_models import (
    SalesOrder,
    SalesOrderItem,
    SalesInvoice,
    SalesAuditLog
)

from auth import get_current_user, require_roles
from generate_invoice_pdf import generate_invoice_pdf


router = APIRouter(
    prefix="/invoices",
    tags=["GST Invoice Management"]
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
# CONSTANTS
# ==========================================

COMPANY_STATE = "Tamil Nadu"

CENT = Decimal("0.01")


def money(value):
    return Decimal(str(value)).quantize(
        CENT,
        rounding=ROUND_HALF_UP
    )


# ==========================================
# VIEW ALL INVOICES
# ==========================================

@router.get("/")
def get_all_invoices(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    invoices = db.query(SalesInvoice).order_by(
        SalesInvoice.id.desc()
    ).all()

    return {
        "total_invoices": len(invoices),
        "invoices": [
            {
                "id": invoice.id,
                "invoice_number": invoice.invoice_number,
                "sales_order_id": invoice.sales_order_id,
                "invoice_date": str(invoice.invoice_date),
                "taxable_amount": str(invoice.taxable_amount),
                "cgst": str(invoice.cgst_amount),
                "sgst": str(invoice.sgst_amount),
                "igst": str(invoice.igst_amount),
                "total_amount": str(invoice.total_amount),
                "status": invoice.status
            }
            for invoice in invoices
        ]
    }


# ==========================================
# VIEW INVOICE DETAILS
# ==========================================

@router.get("/{invoice_id}")
def get_invoice_details(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    invoice = db.query(SalesInvoice).filter(
        SalesInvoice.id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found"
        )

    return {
        "id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "sales_order_id": invoice.sales_order_id,
        "invoice_date": str(invoice.invoice_date),
        "taxable_amount": str(invoice.taxable_amount),
        "cgst": str(invoice.cgst_amount),
        "sgst": str(invoice.sgst_amount),
        "igst": str(invoice.igst_amount),
        "total_amount": str(invoice.total_amount),
        "status": invoice.status
    }


# ==========================================
# GENERATE GST INVOICE
# ==========================================

@router.post("/generate/{order_id}")
def generate_gst_invoice(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT")
    )
):

    try:

        # 1. Retrieve sales order
        order = db.query(SalesOrder).filter(
            SalesOrder.id == order_id
        ).with_for_update().first()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Sales order not found"
            )

        # 2. Validate order status
        if order.status not in (
            "APPROVED",
            "PARTIALLY_APPROVED"
        ):
            raise HTTPException(
                status_code=400,
                detail="Only approved orders can be invoiced"
            )

        # 3. Prevent duplicate invoices
        existing_invoice = db.query(SalesInvoice).filter(
            SalesInvoice.sales_order_id == order_id
        ).first()

        if existing_invoice:
            raise HTTPException(
                status_code=409,
                detail="Invoice already exists for this order"
            )

        # 4. Retrieve customer
        customer = db.query(Customer).filter(
            Customer.id == order.customer_id
        ).first()

        if not customer:
            raise HTTPException(
                status_code=404,
                detail="Customer not found"
            )

        # 5. Retrieve order items
        items = db.query(SalesOrderItem).filter(
            SalesOrderItem.sales_order_id == order_id
        ).all()

        taxable_amount = Decimal("0.00")
        cgst_amount = Decimal("0.00")
        sgst_amount = Decimal("0.00")
        igst_amount = Decimal("0.00")

        invoiced_items = []

        # 6. Calculate GST
        for item in items:

            approved_quantity = Decimal(
                str(item.approved_quantity or 0)
            )

            if approved_quantity <= 0:
                continue

            product = db.query(Product).filter(
                Product.id == item.product_id
            ).first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail="Product not found"
                )

            rate = Decimal(str(product.gst_rate or 0))

            line_taxable = money(
                approved_quantity * Decimal(str(item.unit_price))
            )

            line_gst = money(
                line_taxable * rate / Decimal("100")
            )

            taxable_amount += line_taxable

            invoiced_items.append({
                "product_id": product.id,
                "product_name": product.product_name,
                "quantity": approved_quantity,
                "taxable_amount": line_taxable,
                "gst_rate": rate,
                "gst_amount": line_gst
            })

        if not invoiced_items:
            raise HTTPException(
                status_code=400,
                detail="No approved quantities available for invoicing"
            )

        # 7. Determine intra-state or interstate GST
        if customer.state.strip().lower() == COMPANY_STATE.lower():

            for item in invoiced_items:

                half_tax = money(
                    item["gst_amount"] / Decimal("2")
                )

                cgst_amount += half_tax
                sgst_amount += half_tax

        else:

            for item in invoiced_items:
                igst_amount += item["gst_amount"]

        taxable_amount = money(taxable_amount)
        cgst_amount = money(cgst_amount)
        sgst_amount = money(sgst_amount)
        igst_amount = money(igst_amount)

        total_amount = money(
            taxable_amount +
            cgst_amount +
            sgst_amount +
            igst_amount
        )

        # 8. Generate unique invoice number
        year = date.today().year

        invoice_count = db.query(SalesInvoice).filter(
            SalesInvoice.invoice_number.like(
                f"INV-{year}-%"
            )
        ).count()

        invoice_number = (
            f"INV-{year}-{invoice_count + 1:03d}"
        )

        # 9. Create invoice
        invoice = SalesInvoice(
            invoice_number=invoice_number,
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
        db.flush()

        # 10. Audit log
        db.add(
            SalesAuditLog(
                sales_order_id=order.id,
                action="INVOICE_GENERATED",
                performed_by=current_user.id,
                remarks=f"Invoice {invoice_number} generated"
            )
        )

        db.commit()
        db.refresh(invoice)

        # 11. Generate PDF
        try:

            pdf_path = generate_invoice_pdf(invoice_number)

        except Exception:

            return {
                "message": "Invoice posted, but PDF generation failed",
                "invoice_number": invoice_number,
                "invoice_id": invoice.id,
                "total_amount": str(total_amount)
            }

        return {
            "message": "GST invoice generated successfully",
            "invoice_id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "taxable_amount": str(taxable_amount),
            "cgst": str(cgst_amount),
            "sgst": str(sgst_amount),
            "igst": str(igst_amount),
            "total_amount": str(total_amount),
            "pdf_path": pdf_path
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to generate GST invoice"
        )


# ==========================================
# DOWNLOAD INVOICE PDF
# ==========================================

@router.get("/{invoice_id}/pdf")
def download_invoice_pdf(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # 1. Retrieve invoice
    invoice = db.query(SalesInvoice).filter(
        SalesInvoice.id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(
            status_code=404,
            detail="Invoice not found"
        )

    # 2. Validate invoice status
    if invoice.status != "POSTED":
        raise HTTPException(
            status_code=400,
            detail="Only posted invoices can be downloaded"
        )

    # 3. Determine PDF location
    pdf_path = (
        Path(__file__).resolve().parent
        / "generated_invoices"
        / f"{invoice.invoice_number}.pdf"
    )

    # 4. Generate PDF automatically if missing
    if not pdf_path.is_file():

        try:

            generate_invoice_pdf(invoice.invoice_number)

        except Exception as error:

            print(
                f"PDF generation failed for "
                f"{invoice.invoice_number}: {error}"
            )

            raise HTTPException(
                status_code=500,
                detail="Unable to generate invoice PDF"
            )

    # 5. Verify generated PDF
    if not pdf_path.is_file():

        raise HTTPException(
            status_code=500,
            detail="Invoice PDF could not be created"
        )

    # 6. Return PDF to frontend
    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        filename=f"{invoice.invoice_number}.pdf"
    )