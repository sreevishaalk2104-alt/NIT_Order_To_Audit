from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    Numeric,
    ForeignKey,
    Boolean
)
from sqlalchemy.sql import func

from database import Base


# ==========================================
# 1. SALES ORDER MODEL
# ==========================================

class SalesOrder(Base):
    __tablename__ = "sales_orders"

    id = Column(Integer, primary_key=True, index=True)

    order_number = Column(String(100), unique=True, nullable=False)

    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False
    )

    order_date = Column(Date, nullable=False)

    status = Column(String(30), default="PENDING")

    total_quantity = Column(Numeric(12, 3), default=0)

    subtotal = Column(Numeric(12, 2), default=0)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# ==========================================
# 2. SALES ORDER ITEM MODEL
# ==========================================

class SalesOrderItem(Base):
    __tablename__ = "sales_order_items"

    id = Column(Integer, primary_key=True, index=True)

    sales_order_id = Column(
        Integer,
        ForeignKey("sales_orders.id"),
        nullable=False
    )

    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )

    ordered_quantity = Column(Numeric(12, 3), nullable=False)

    approved_quantity = Column(Numeric(12, 3), default=0)

    unit_price = Column(Numeric(12, 2), nullable=False)

    line_total = Column(Numeric(12, 2), nullable=False)


# ==========================================
# 3. SALES INVOICE MODEL
# ==========================================

class SalesInvoice(Base):
    __tablename__ = "sales_invoices"

    id = Column(Integer, primary_key=True, index=True)

    invoice_number = Column(String(100), unique=True, nullable=False)

    sales_order_id = Column(
        Integer,
        ForeignKey("sales_orders.id"),
        nullable=False
    )

    invoice_date = Column(Date, nullable=False)

    taxable_amount = Column(Numeric(12, 2), nullable=False)

    cgst_amount = Column(Numeric(12, 2), default=0)

    sgst_amount = Column(Numeric(12, 2), default=0)

    igst_amount = Column(Numeric(12, 2), default=0)

    total_amount = Column(Numeric(12, 2), nullable=False)

    status = Column(String(30), default="DRAFT")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# ==========================================
# 4. DISPATCH MODEL
# ==========================================

class Dispatch(Base):
    __tablename__ = "dispatches"

    id = Column(Integer, primary_key=True, index=True)

    dispatch_number = Column(String(100), unique=True, nullable=False)

    sales_order_id = Column(
        Integer,
        ForeignKey("sales_orders.id"),
        nullable=False
    )

    invoice_id = Column(
        Integer,
        ForeignKey("sales_invoices.id"),
        nullable=True
    )

    dispatch_date = Column(Date, nullable=False)

    dispatched_quantity = Column(Numeric(12, 3), nullable=False)

    status = Column(String(30), default="DISPATCHED")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# ==========================================
# 5. PAYMENT MODEL
# ==========================================

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    invoice_id = Column(
        Integer,
        ForeignKey("sales_invoices.id"),
        nullable=False
    )

    payment_reference = Column(String(100), unique=True, nullable=False)

    payment_date = Column(Date, nullable=False)

    amount = Column(Numeric(12, 2), nullable=False)

    payment_mode = Column(String(50))

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# ==========================================
# 6. AUDIT LOG MODEL
# ==========================================

class SalesAuditLog(Base):
    __tablename__ = "sales_audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    sales_order_id = Column(
        Integer,
        ForeignKey("sales_orders.id"),
        nullable=False
    )

    action = Column(String(100), nullable=False)

    performed_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    remarks = Column(String(255))

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )