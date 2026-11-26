from decimal import Decimal

from sqlalchemy import func

from database import SessionLocal

from models import (
    RawMaterial,
    StockLedger,
    Product,
    FinishedGoodsLedger,
    ProductionRun,
    ProductionMaterial,
    Customer
)

from sales_models import (
    SalesOrder,
    SalesInvoice,
    Dispatch,
    Payment
)


# =====================================================
# REPORT 1: STOCK SUMMARY
# =====================================================

def generate_stock_summary():
    session = SessionLocal()

    try:
        print("\n========================================")
        print("           STOCK SUMMARY REPORT")
        print("========================================")

        print("\nRAW MATERIAL STOCK")
        print("----------------------------------------")

        materials = session.query(RawMaterial).all()

        for material in materials:
            quantity_in = (
                session.query(
                    func.coalesce(func.sum(StockLedger.quantity_in), 0)
                )
                .filter(StockLedger.material_id == material.id)
                .scalar()
            )

            quantity_out = (
                session.query(
                    func.coalesce(func.sum(StockLedger.quantity_out), 0)
                )
                .filter(StockLedger.material_id == material.id)
                .scalar()
            )

            closing_stock = quantity_in - quantity_out

            print(
                f"{material.material_name}: "
                f"{closing_stock:.3f} {material.unit}"
            )

        print("\nFINISHED GOODS STOCK")
        print("----------------------------------------")

        products = session.query(Product).all()

        for product in products:
            quantity_in = (
                session.query(
                    func.coalesce(
                        func.sum(FinishedGoodsLedger.quantity_in), 0
                    )
                )
                .filter(FinishedGoodsLedger.product_id == product.id)
                .scalar()
            )

            quantity_out = (
                session.query(
                    func.coalesce(
                        func.sum(FinishedGoodsLedger.quantity_out), 0
                    )
                )
                .filter(FinishedGoodsLedger.product_id == product.id)
                .scalar()
            )

            closing_stock = quantity_in - quantity_out

            print(
                f"{product.product_name}: "
                f"{closing_stock:.3f} {product.unit}"
            )

        print("\nSTOCK REPORT COMPLETED")

    except Exception as error:
        print("Stock Report Error:", error)

    finally:
        session.close()


# =====================================================
# REPORT 2: SALES REGISTER
# =====================================================

def generate_sales_register():
    session = SessionLocal()

    try:
        print("\n========================================")
        print("              SALES REGISTER")
        print("========================================")

        records = (
            session.query(
                SalesOrder,
                Customer,
                SalesInvoice,
                Dispatch
            )
            .join(
                Customer,
                SalesOrder.customer_id == Customer.id
            )
            .outerjoin(
                SalesInvoice,
                SalesInvoice.sales_order_id == SalesOrder.id
            )
            .outerjoin(
                Dispatch,
                Dispatch.sales_order_id == SalesOrder.id
            )
            .order_by(SalesOrder.id)
            .all()
        )

        total_taxable = Decimal("0.00")
        total_gst = Decimal("0.00")
        total_invoice_value = Decimal("0.00")

        print(
            f"{'ORDER':<16}"
            f"{'CUSTOMER':<18}"
            f"{'INVOICE':<20}"
            f"{'TAXABLE':>12}"
            f"{'GST':>10}"
            f"{'TOTAL':>12}"
        )

        print("-" * 88)

        for order, customer, invoice, dispatch in records:
            if invoice:
                taxable = Decimal(str(invoice.taxable_amount))
                cgst = Decimal(str(invoice.cgst_amount))
                sgst = Decimal(str(invoice.sgst_amount))
                igst = Decimal(str(invoice.igst_amount))
                total = Decimal(str(invoice.total_amount))

                gst = cgst + sgst + igst

                total_taxable += taxable
                total_gst += gst
                total_invoice_value += total

                print(
                    f"{order.order_number:<16}"
                    f"{customer.customer_name:<18}"
                    f"{invoice.invoice_number:<20}"
                    f"{taxable:>12.2f}"
                    f"{gst:>10.2f}"
                    f"{total:>12.2f}"
                )
            else:
                print(
                    f"{order.order_number:<16}"
                    f"{customer.customer_name:<18}"
                    f"{'Not Invoiced':<20}"
                )

            if dispatch:
                print(
                    f"  Dispatch: {dispatch.dispatch_number} "
                    f"| Quantity: {dispatch.dispatched_quantity}"
                )

            print(f"  Order Status: {order.status}")

        print("-" * 88)
        print(f"Total Taxable Amount : {total_taxable:.2f}")
        print(f"Total GST            : {total_gst:.2f}")
        print(f"Total Invoice Value  : {total_invoice_value:.2f}")

        print("\nSALES REGISTER COMPLETED")

    except Exception as error:
        print("Sales Register Error:", error)

    finally:
        session.close()


# =====================================================
# REPORT 3: PRODUCTION VARIANCE
# =====================================================

def generate_production_variance():
    session = SessionLocal()

    try:
        print("\n========================================")
        print("        PRODUCTION VARIANCE REPORT")
        print("========================================")

        production_runs = (
            session.query(ProductionRun)
            .order_by(ProductionRun.id)
            .all()
        )

        for run in production_runs:
            planned_output = Decimal(str(run.planned_output))
            actual_output = Decimal(str(run.actual_good_output))

            output_variance = actual_output - planned_output

            if planned_output != 0:
                yield_variance = (
                    output_variance / planned_output
                ) * Decimal("100")
            else:
                yield_variance = Decimal("0")

            print(f"\nProduction Batch: {run.batch_number}")
            print("----------------------------------------")

            print(f"Planned Output : {planned_output:.3f} packets")
            print(f"Actual Output  : {actual_output:.3f} packets")
            print(f"Output Variance: {output_variance:.3f} packets")
            print(f"Yield Variance : {yield_variance:.2f}%")

            print("\nMATERIAL CONSUMPTION")
            print("----------------------------------------")

            materials = (
                session.query(ProductionMaterial, RawMaterial)
                .join(
                    RawMaterial,
                    ProductionMaterial.material_id == RawMaterial.id
                )
                .filter(
                    ProductionMaterial.production_run_id == run.id
                )
                .all()
            )

            print(
                f"{'MATERIAL':<16}"
                f"{'PLANNED':>12}"
                f"{'ACTUAL':>12}"
                f"{'VARIANCE':>12}"
                f"{'VAR %':>10}"
            )

            for production_material, material in materials:
                planned = Decimal(
                    str(production_material.planned_quantity)
                )

                actual = Decimal(
                    str(production_material.actual_quantity)
                )

                variance = actual - planned

                if planned != 0:
                    variance_percentage = (
                        variance / planned
                    ) * Decimal("100")
                else:
                    variance_percentage = Decimal("0")

                print(
                    f"{material.material_name:<16}"
                    f"{planned:>12.3f}"
                    f"{actual:>12.3f}"
                    f"{variance:>12.3f}"
                    f"{variance_percentage:>9.2f}%"
                )

        print("\n========================================")
        print("   PRODUCTION VARIANCE REPORT COMPLETED")
        print("========================================")

    except Exception as error:
        print("Production Variance Error:", error)

    finally:
        session.close()


# =====================================================
# REPORT 4: RECEIVABLES REPORT
# =====================================================

def generate_receivables_report():
    session = SessionLocal()

    try:
        print("\n========================================")
        print("            RECEIVABLES REPORT")
        print("========================================")

        invoices = (
            session.query(
                SalesInvoice,
                SalesOrder,
                Customer
            )
            .join(
                SalesOrder,
                SalesInvoice.sales_order_id == SalesOrder.id
            )
            .join(
                Customer,
                SalesOrder.customer_id == Customer.id
            )
            .order_by(SalesInvoice.id)
            .all()
        )

        total_invoiced = Decimal("0.00")
        total_received = Decimal("0.00")
        total_outstanding = Decimal("0.00")

        print(
            f"{'CUSTOMER':<18}"
            f"{'INVOICE':<20}"
            f"{'INVOICED':>12}"
            f"{'RECEIVED':>12}"
            f"{'OUTSTANDING':>14}"
            f"{'STATUS':>16}"
        )

        print("-" * 96)

        for invoice, order, customer in invoices:
            invoice_amount = Decimal(str(invoice.total_amount))

            payment_total = (
                session.query(
                    func.coalesce(func.sum(Payment.amount), 0)
                )
                .filter(Payment.invoice_id == invoice.id)
                .scalar()
            )

            received = Decimal(str(payment_total))
            outstanding = invoice_amount - received

            if received <= 0:
                payment_status = "UNPAID"
            elif outstanding > 0:
                payment_status = "PARTIALLY PAID"
            elif outstanding == 0:
                payment_status = "PAID"
            else:
                payment_status = "OVERPAID"

            total_invoiced += invoice_amount
            total_received += received
            total_outstanding += outstanding

            print(
                f"{customer.customer_name:<18}"
                f"{invoice.invoice_number:<20}"
                f"{invoice_amount:>12.2f}"
                f"{received:>12.2f}"
                f"{outstanding:>14.2f}"
                f"{payment_status:>16}"
            )

        print("-" * 96)

        print(f"Total Invoiced    : Rs. {total_invoiced:.2f}")
        print(f"Total Received    : Rs. {total_received:.2f}")
        print(f"Total Outstanding : Rs. {total_outstanding:.2f}")

        print("\nRECEIVABLES REPORT COMPLETED")

    except Exception as error:
        print("Receivables Report Error:", error)

    finally:
        session.close()


# =====================================================
# RUN ALL FOUR REPORTS
# =====================================================

if __name__ == "__main__":
    generate_stock_summary()
    generate_sales_register()
    generate_production_variance()
    generate_receivables_report()