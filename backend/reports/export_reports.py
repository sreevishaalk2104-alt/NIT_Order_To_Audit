from __future__ import annotations

import csv
import os
import sys
from collections import defaultdict
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from sqlalchemy import func

# Import core models first so foreign-key metadata is registered.
import models
import sales_models

from database import SessionLocal
from models import (
    RawMaterial,
    StockLedger,
    Product,
    FinishedGoodsLedger,
    ProductionRun,
    ProductionMaterial,
    ProductionExpense,
    BOM,
)
from sales_models import (
    SalesOrder,
    SalesInvoice,
    Dispatch,
    Payment,
)


EXPORT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "generated_reports",
)
os.makedirs(EXPORT_DIR, exist_ok=True)

CENT = Decimal("0.01")
ZERO = Decimal("0.00")


def to_decimal(value):
    """Convert database Numeric values to Decimal without float arithmetic."""
    if value is None:
        return Decimal("0")
    return value if isinstance(value, Decimal) else Decimal(str(value))


def money(value):
    return to_decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def clean_value(value):
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value


def export_csv(filename, headers, rows):
    """Write a CSV even when there are no data rows."""
    filepath = os.path.join(EXPORT_DIR, filename)
    with open(filepath, "w", newline="", encoding="utf-8-sig") as file:
        writer = csv.DictWriter(file, fieldnames=headers, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({
                key: clean_value(row.get(key))
                for key in headers
            })
    print("CSV Created:", filepath)
    return filepath


def get_stock_summary(db):
    """Return raw-material and finished-goods balances in separate categories."""
    rows = []

    materials = db.query(RawMaterial).order_by(RawMaterial.material_name).all()
    for material in materials:
        incoming, outgoing = db.query(
            func.coalesce(func.sum(StockLedger.quantity_in), 0),
            func.coalesce(func.sum(StockLedger.quantity_out), 0),
        ).filter(StockLedger.material_id == material.id).one()

        rows.append({
            "Stock Category": "RAW MATERIAL",
            "Item": material.material_name,
            "SKU": material.sku,
            "Unit": material.unit,
            "Total In": to_decimal(incoming),
            "Total Out": to_decimal(outgoing),
            "Closing Stock": to_decimal(incoming) - to_decimal(outgoing),
        })

    products = db.query(Product).order_by(Product.product_name).all()
    for product in products:
        incoming, outgoing = db.query(
            func.coalesce(func.sum(FinishedGoodsLedger.quantity_in), 0),
            func.coalesce(func.sum(FinishedGoodsLedger.quantity_out), 0),
        ).filter(FinishedGoodsLedger.product_id == product.id).one()

        rows.append({
            "Stock Category": "FINISHED GOODS",
            "Item": product.product_name,
            "SKU": product.sku,
            "Unit": product.unit,
            "Total In": to_decimal(incoming),
            "Total Out": to_decimal(outgoing),
            "Closing Stock": to_decimal(incoming) - to_decimal(outgoing),
        })

    return rows


def get_sales_register(db):
    """One row per invoice; aggregate dispatches to avoid join multiplication."""
    dispatch_rows = db.query(
        Dispatch.sales_order_id,
        func.coalesce(func.sum(Dispatch.dispatched_quantity), 0),
    ).group_by(Dispatch.sales_order_id).all()
    dispatched_by_order = {
        order_id: to_decimal(quantity)
        for order_id, quantity in dispatch_rows
    }

    dispatch_numbers = defaultdict(list)
    for order_id, dispatch_number in db.query(
        Dispatch.sales_order_id, Dispatch.dispatch_number
    ).order_by(Dispatch.dispatch_number).all():
        dispatch_numbers[order_id].append(dispatch_number)

    records = (
        db.query(SalesInvoice, SalesOrder, models.Customer)
        .join(SalesOrder, SalesInvoice.sales_order_id == SalesOrder.id)
        .join(models.Customer, SalesOrder.customer_id == models.Customer.id)
        .order_by(SalesInvoice.invoice_date, SalesInvoice.invoice_number)
        .all()
    )

    rows = []
    for invoice, order, customer in records:
        rows.append({
            "Order Number": order.order_number,
            "Customer": customer.customer_name,
            "Customer State": customer.state,
            "Order Date": order.order_date,
            "Invoice Number": invoice.invoice_number,
            "Invoice Date": invoice.invoice_date,
            "Taxable Amount": money(invoice.taxable_amount),
            "CGST": money(invoice.cgst_amount),
            "SGST": money(invoice.sgst_amount),
            "IGST": money(invoice.igst_amount),
            "Invoice Total": money(invoice.total_amount),
            "Dispatch Numbers": ", ".join(dispatch_numbers[order.id]),
            "Total Dispatched Quantity": dispatched_by_order.get(order.id, ZERO),
            "Order Status": order.status,
            "Invoice Status": invoice.status,
        })

    return rows


def get_production_variance(db):
    records = (
        db.query(ProductionRun, BOM, models.Product)
        .join(BOM, ProductionRun.bom_id == BOM.id)
        .join(models.Product, BOM.product_id == models.Product.id)
        .order_by(ProductionRun.production_date, ProductionRun.batch_number)
        .all()
    )

    rows = []
    for batch, bom, product in records:
        planned = to_decimal(batch.planned_output)
        actual = to_decimal(batch.actual_good_output)
        variance = actual - planned
        percentage = (variance / planned * Decimal("100")) if planned else ZERO

        rows.append({
            "Batch Number": batch.batch_number,
            "Production Date": batch.production_date,
            "Product": product.product_name,
            "BOM": bom.bom_name,
            "Planned Output": planned,
            "Actual Good Output": actual,
            "Output Variance": variance,
            "Yield Variance Percentage": money(percentage),
            "Production Status": batch.status,
        })

    return rows


def get_receivables(db):
    records = (
        db.query(SalesInvoice, SalesOrder, models.Customer)
        .join(SalesOrder, SalesInvoice.sales_order_id == SalesOrder.id)
        .join(models.Customer, SalesOrder.customer_id == models.Customer.id)
        .order_by(SalesInvoice.invoice_date, SalesInvoice.invoice_number)
        .all()
    )

    rows = []
    for invoice, order, customer in records:
        received = db.query(
            func.coalesce(func.sum(Payment.amount), 0)
        ).filter(Payment.invoice_id == invoice.id).scalar()
        received = to_decimal(received)

        total = to_decimal(invoice.total_amount)
        outstanding = total - received

        if outstanding <= 0:
            payment_status = "PAID"
        elif received > 0:
            payment_status = "PARTIALLY PAID"
        else:
            payment_status = "UNPAID"

        rows.append({
            "Invoice Number": invoice.invoice_number,
            "Invoice Date": invoice.invoice_date,
            "Order Number": order.order_number,
            "Customer": customer.customer_name,
            "Invoice Amount": money(total),
            "Amount Received": money(received),
            "Outstanding": money(max(outstanding, ZERO)),
            "Credit / Overpayment": money(max(-outstanding, ZERO)),
            "Payment Status": payment_status,
        })

    return rows


def get_production_costing(db):
    batches = db.query(ProductionRun).order_by(
        ProductionRun.production_date, ProductionRun.batch_number
    ).all()

    rows = []
    for batch in batches:
        materials = db.query(ProductionMaterial).filter(
            ProductionMaterial.production_run_id == batch.id
        ).all()

        expenses = db.query(ProductionExpense).filter(
            ProductionExpense.production_run_id == batch.id
        ).all()

        material_cost = sum(
            (
                to_decimal(item.actual_quantity) * to_decimal(item.unit_cost)
                for item in materials
            ),
            Decimal("0.00"),
        )

        expense_cost = sum(
            (to_decimal(item.amount) for item in expenses),
            Decimal("0.00"),
        )

        labour_cost = sum(
            (
                to_decimal(item.amount)
                for item in expenses
                if "labour" in (item.expense_type or "").lower()
            ),
            Decimal("0.00"),
        )

        utility_cost = sum(
            (
                to_decimal(item.amount)
                for item in expenses
                if any(
                    term in (item.expense_type or "").lower()
                    for term in ("gas", "power", "electric", "utility")
                )
            ),
            Decimal("0.00"),
        )

        other_expenses = expense_cost - labour_cost - utility_cost
        total_cost = material_cost + expense_cost
        output = to_decimal(batch.actual_good_output)
        cost_per_unit = total_cost / output if output > 0 else ZERO

        rows.append({
            "Batch Number": batch.batch_number,
            "Production Date": batch.production_date,
            "Planned Output": to_decimal(batch.planned_output),
            "Actual Good Output": output,
            "Raw Material Cost": money(material_cost),
            "Labour Cost": money(labour_cost),
            "Utilities Cost": money(utility_cost),
            "Other Expenses": money(other_expenses),
            "Total Production Cost": money(total_cost),
            "Cost Per Good Unit": money(cost_per_unit) if output > 0 else ZERO,
            "Production Status": batch.status,
        })

    return rows


def get_audit_summary(db):
    return [
        {"Record Type": "Raw Material Movements", "Records": db.query(StockLedger).count()},
        {"Record Type": "Finished Goods Movements", "Records": db.query(FinishedGoodsLedger).count()},
        {"Record Type": "Purchases", "Records": db.query(models.Purchase).count()},
        {"Record Type": "Production Runs", "Records": db.query(ProductionRun).count()},
        {"Record Type": "Sales Invoices", "Records": db.query(SalesInvoice).count()},
        {"Record Type": "Dispatches", "Records": db.query(Dispatch).count()},
        {"Record Type": "Payments", "Records": db.query(Payment).count()},
    ]


def create_excel_report(reports):
    filepath = os.path.join(EXPORT_DIR, "Complete_Audit_Reports.xlsx")
    workbook = Workbook()
    workbook.remove(workbook.active)

    for report_name, rows in reports.items():
        sheet = workbook.create_sheet(title=report_name[:31])

        if not rows:
            sheet.append(["No records available"])
            continue

        headers = list(rows[0].keys())
        sheet.append(headers)

        for row in rows:
            sheet.append([clean_value(row.get(header)) for header in headers])

        for cell in sheet[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(fill_type="solid", fgColor="123047")
            cell.alignment = Alignment(horizontal="center")

        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions

        for column in sheet.columns:
            max_length = max(len(str(cell.value or "")) for cell in column)
            column_letter = get_column_letter(column[0].column)
            sheet.column_dimensions[column_letter].width = min(max(max_length + 3, 12), 36)

    workbook.save(filepath)
    print("Excel Workbook Created:", filepath)
    return filepath


def generate_all_exports():
    """Generate five CSV reports and one consolidated Excel workbook."""
    db = SessionLocal()
    try:
        reports = {
            "Stock Summary": get_stock_summary(db),
            "Sales Register": get_sales_register(db),
            "Production Variance": get_production_variance(db),
            "Receivables": get_receivables(db),
            "Production Costing": get_production_costing(db),
            "Audit Summary": get_audit_summary(db),
        }

        csv_files = {
            "Stock_Summary.csv": "Stock Summary",
            "Sales_Register.csv": "Sales Register",
            "Production_Variance.csv": "Production Variance",
            "Receivables.csv": "Receivables",
            "Production_Costing.csv": "Production Costing",
        }

        generated_files = []
        for filename, report_name in csv_files.items():
            rows = reports[report_name]
            headers = list(rows[0].keys()) if rows else ["No records"]
            generated_files.append(export_csv(filename, headers, rows))

        generated_files.append(create_excel_report(reports))

        print("\n===================================")
        print("ALL REPORT EXPORTS COMPLETED")
        print("===================================")
        for filepath in generated_files:
            print(filepath)

        return generated_files
    except Exception as error:
        print("Export Error:", error)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    generate_all_exports()
