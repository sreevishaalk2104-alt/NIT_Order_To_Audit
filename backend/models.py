from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    Numeric,
    ForeignKey,
    Date
)
from sqlalchemy.sql import func

from database import Base


# ==========================================
# 1. USER MODEL
# ==========================================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ==========================================
# 2. CUSTOMER MODEL
# ==========================================

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_name = Column(String(150), nullable=False)
    customer_type = Column(String(50))
    state = Column(String(100), nullable=False)
    gst_number = Column(String(20))
    phone = Column(String(20))
    address = Column(String(255))
    is_active = Column(Boolean, default=True)


# ==========================================
# 3. PRODUCT MODEL
# ==========================================

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String(150), nullable=False)
    sku = Column(String(50), unique=True, nullable=False)
    unit = Column(String(20), nullable=False)
    selling_price = Column(Numeric(12, 2), nullable=False)
    gst_rate = Column(Numeric(5, 2), default=0)
    is_active = Column(Boolean, default=True)


# ==========================================
# 4. RAW MATERIAL MODEL
# ==========================================

class RawMaterial(Base):
    __tablename__ = "raw_materials"

    id = Column(Integer, primary_key=True, index=True)
    material_name = Column(String(150), nullable=False)
    sku = Column(String(50), unique=True, nullable=False)
    unit = Column(String(20), nullable=False)
    is_active = Column(Boolean, default=True)


# ==========================================
# 5. STOCK LEDGER MODEL
# ==========================================

class StockLedger(Base):
    __tablename__ = "stock_ledger"

    id = Column(Integer, primary_key=True, index=True)

    material_id = Column(
        Integer,
        ForeignKey("raw_materials.id"),
        nullable=False
    )

    transaction_type = Column(String(50), nullable=False)
    reference_number = Column(String(100), nullable=False)

    quantity_in = Column(Numeric(12, 3), default=0)
    quantity_out = Column(Numeric(12, 3), default=0)

    unit_cost = Column(Numeric(12, 2), nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ==========================================
# 6. SUPPLIER MODEL
# ==========================================

class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    supplier_name = Column(String(150), nullable=False)
    gst_number = Column(String(20))
    state = Column(String(100))
    phone = Column(String(20))
    address = Column(String(255))
    is_active = Column(Boolean, default=True)


# ==========================================
# 7. PURCHASE MODEL
# ==========================================

class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(Integer, primary_key=True, index=True)

    supplier_id = Column(
        Integer,
        ForeignKey("suppliers.id"),
        nullable=False
    )

    supplier_invoice_number = Column(String(100), unique=True, nullable=False)
    purchase_date = Column(Date, nullable=False)
    status = Column(String(30), default="DRAFT")
    total_amount = Column(Numeric(12, 2), default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ==========================================
# 8. PURCHASE ITEM MODEL
# ==========================================

class PurchaseItem(Base):
    __tablename__ = "purchase_items"

    id = Column(Integer, primary_key=True, index=True)

    purchase_id = Column(
        Integer,
        ForeignKey("purchases.id"),
        nullable=False
    )

    material_id = Column(
        Integer,
        ForeignKey("raw_materials.id"),
        nullable=False
    )

    quantity = Column(Numeric(12, 3), nullable=False)
    unit_cost = Column(Numeric(12, 2), nullable=False)
    line_total = Column(Numeric(12, 2), nullable=False)


# ==========================================
# 9. BILL OF MATERIALS (BOM) MODEL
# ==========================================

class BOM(Base):
    __tablename__ = "boms"

    id = Column(Integer, primary_key=True, index=True)

    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )

    bom_name = Column(String(150), nullable=False)
    batch_output_qty = Column(Numeric(12, 3), nullable=False)
    output_unit = Column(String(20), nullable=False)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ==========================================
# 10. BOM ITEM MODEL
# ==========================================

class BOMItem(Base):
    __tablename__ = "bom_items"

    id = Column(Integer, primary_key=True, index=True)

    bom_id = Column(
        Integer,
        ForeignKey("boms.id"),
        nullable=False
    )

    material_id = Column(
        Integer,
        ForeignKey("raw_materials.id"),
        nullable=False
    )

    quantity_required = Column(Numeric(12, 3), nullable=False)


# ==========================================
# 11. PRODUCTION RUN MODEL
# ==========================================

class ProductionRun(Base):
    __tablename__ = "production_runs"

    id = Column(Integer, primary_key=True, index=True)

    bom_id = Column(
        Integer,
        ForeignKey("boms.id"),
        nullable=False
    )

    batch_number = Column(String(100), unique=True, nullable=False)

    planned_output = Column(Numeric(12, 3), nullable=False)
    actual_good_output = Column(Numeric(12, 3), default=0)

    status = Column(String(30), default="PLANNED")
    production_date = Column(Date, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ==========================================
# 12. PRODUCTION MATERIAL MODEL
# ==========================================

class ProductionMaterial(Base):
    __tablename__ = "production_materials"

    id = Column(Integer, primary_key=True, index=True)

    production_run_id = Column(
        Integer,
        ForeignKey("production_runs.id"),
        nullable=False
    )

    material_id = Column(
        Integer,
        ForeignKey("raw_materials.id"),
        nullable=False
    )

    planned_quantity = Column(Numeric(12, 3), nullable=False)
    actual_quantity = Column(Numeric(12, 3), nullable=False)
    unit_cost = Column(Numeric(12, 2), nullable=False)


# ==========================================
# 13. FINISHED GOODS LEDGER MODEL
# ==========================================

class FinishedGoodsLedger(Base):
    __tablename__ = "finished_goods_ledger"

    id = Column(Integer, primary_key=True, index=True)

    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )

    # Nullable because opening stock is not linked
    # to a production run.
    production_run_id = Column(
        Integer,
        ForeignKey("production_runs.id"),
        nullable=True
    )

    transaction_type = Column(String(50), nullable=False)
    reference_number = Column(String(100), nullable=False)

    quantity_in = Column(Numeric(12, 3), default=0)
    quantity_out = Column(Numeric(12, 3), default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # ==========================================
# 14. PRODUCTION EXPENSE MODEL
# ==========================================

class ProductionExpense(Base):
    __tablename__ = "production_expenses"

    id = Column(Integer, primary_key=True, index=True)

    production_run_id = Column(
        Integer,
        ForeignKey("production_runs.id"),
        nullable=False
    )

    expense_type = Column(String(100), nullable=False)
    description = Column(String(255))

    amount = Column(Numeric(12, 2), nullable=False)

    reference_number = Column(String(100), unique=True, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )