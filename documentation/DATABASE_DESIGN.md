# ORDER TO AUDIT
## Database Design Document

**Integrated Manufacturing & Business Management System**

*From Order Processing to Complete Business Traceability.*

---

## 1. Introduction

ORDER TO AUDIT uses PostgreSQL as its primary relational database.

The database stores and manages information related to users, customers, products, raw materials, purchases, production, sales, invoices, dispatches, payments and audit records.

SQLAlchemy ORM is used to interact with the database through the FastAPI backend.

---

## 2. Database Overview

**Database Name:** `order_to_audit`

**Database Management System:** PostgreSQL

**ORM:** SQLAlchemy

The database is organized into the following functional groups:

1. User Management
2. Customer and Product Management
3. Inventory Management
4. Purchase Management
5. Production Management
6. Sales Management
7. Financial Management
8. Audit Management

---

## 3. Main Database Tables

### 3.1 User Management

#### Users

Stores application user information.

| Column | Description |
|---|---|
| id | Primary key |
| full_name | User's full name |
| email | User email address |
| hashed_password | Hashed login password |
| role | Assigned user role |
| is_active | Account status |
| created_at | Account creation timestamp |

Supported roles include ADMIN, SALESMAN, PRODUCTION, ACCOUNTANT and OWNER.

### 3.2 Customer and Product Management

#### Customers

Stores customer master information.

| Column | Description |
|---|---|
| id | Primary key |
| customer_name | Customer name |
| customer_type | Customer category |
| state | Customer state |
| gst_number | GST registration number |
| phone | Contact number |
| address | Customer address |
| is_active | Customer status |

#### Products

Stores finished product details.

| Column | Description |
|---|---|
| id | Primary key |
| product_name | Product name |
| sku | Product SKU |
| unit | Measurement unit |
| selling_price | Selling price |
| gst_rate | Applicable GST rate |
| is_active | Product status |

### 3.3 Inventory Management

#### RawMaterials

Stores raw-material master information.

| Column | Description |
|---|---|
| id | Primary key |
| material_name | Material name |
| sku | Material SKU |
| unit | Measurement unit |
| is_active | Material status |

#### StockLedger

Maintains raw-material stock movements.

| Column | Description |
|---|---|
| id | Primary key |
| material_id | Reference to RawMaterials |
| transaction_type | Movement type |
| reference_number | Transaction reference |
| quantity_in | Incoming quantity |
| quantity_out | Outgoing quantity |
| unit_cost | Cost per unit |
| created_at | Transaction timestamp |

The stock ledger provides a transaction history for raw-material inventory.

#### FinishedGoodsLedger

Maintains finished-goods stock movements.

| Column | Description |
|---|---|
| id | Primary key |
| product_id | Reference to Products |
| production_run_id | Related production run, if applicable |
| transaction_type | Movement type |
| reference_number | Transaction reference |
| quantity_in | Incoming quantity |
| quantity_out | Outgoing quantity |
| created_at | Transaction timestamp |

Finished-goods movements include opening stock, production output and sales dispatches.

### 3.4 Purchase Management

#### Suppliers

Stores supplier master information.

#### Purchases

Stores supplier purchase transactions.

| Column | Description |
|---|---|
| id | Primary key |
| supplier_id | Supplier reference |
| supplier_invoice_number | Supplier invoice reference |
| purchase_date | Purchase date |
| status | Purchase status |
| total_amount | Purchase total |

#### PurchaseItems

Stores individual material items associated with a purchase.

### 3.5 Production Management

#### BOM

Stores Bill of Materials information.

| Column | Description |
|---|---|
| id | Primary key |
| product_id | Finished product reference |
| bom_name | Recipe name |
| planned_output | Planned production quantity |
| is_active | BOM status |

#### BOMItems

Stores the raw materials required by a BOM.

| Column | Description |
|---|---|
| id | Primary key |
| bom_id | BOM reference |
| material_id | Raw-material reference |
| quantity_required | Planned material quantity |

#### ProductionRuns

Stores production batch information.

| Column | Description |
|---|---|
| id | Primary key |
| bom_id | BOM reference |
| batch_number | Unique batch identifier |
| planned_output | Planned production output |
| actual_good_output | Actual good output |
| status | Production status |
| production_date | Production date |

#### ProductionMaterials

Stores planned and actual material consumption.

| Column | Description |
|---|---|
| id | Primary key |
| production_run_id | Production run reference |
| material_id | Raw-material reference |
| planned_quantity | Planned consumption |
| actual_quantity | Actual consumption |
| unit_cost | Material unit cost |

#### ProductionExpenses

Stores production-related expenses.

| Column | Description |
|---|---|
| id | Primary key |
| production_run_id | Production run reference |
| expense_type | Expense category |
| description | Expense description |
| amount | Expense amount |
| reference_number | Unique expense reference |
| created_at | Record timestamp |

### 3.6 Sales Management

#### SalesOrders

Stores customer sales orders.

| Column | Description |
|---|---|
| id | Primary key |
| order_number | Unique order identifier |
| customer_id | Customer reference |
| order_date | Order date |
| status | Order status |
| total_quantity | Ordered quantity |
| subtotal | Order subtotal |

#### SalesOrderItems

Stores products and quantities belonging to sales orders.

#### SalesInvoices

Stores generated GST invoice information.

| Column | Description |
|---|---|
| id | Primary key |
| invoice_number | Unique invoice number |
| sales_order_id | Related sales order |
| invoice_date | Invoice date |
| taxable_amount | Taxable value |
| cgst_amount | CGST amount |
| sgst_amount | SGST amount |
| igst_amount | IGST amount |
| total_amount | Invoice total |
| status | Invoice status |

#### Dispatches

Stores finished-goods dispatch transactions.

| Column | Description |
|---|---|
| id | Primary key |
| dispatch_number | Dispatch identifier |
| sales_order_id | Related sales order |
| invoice_id | Related invoice, if applicable |
| dispatch_date | Dispatch date |
| dispatched_quantity | Dispatched quantity |
| status | Dispatch status |

### 3.7 Financial Management

#### Payments

Stores customer payment information.

| Column | Description |
|---|---|
| id | Primary key |
| invoice_id | Related invoice |
| payment_reference | Payment reference |
| payment_date | Payment date |
| amount | Payment amount |
| payment_mode | Payment method |

Payment records are used to calculate received amounts and outstanding receivables.

### 3.8 Audit Management

#### SalesAuditLogs

Maintains sales-related activity history.

| Column | Description |
|---|---|
| id | Primary key |
| sales_order_id | Related sales order |
| action | Action performed |
| performed_by | User reference; nullable |
| remarks | Activity details |
| created_at | Activity timestamp |

The audit log records actions such as order creation, approval, partial approval and rejection.

Historical records without a user attribution remain identifiable as unattributed records.

---

## 4. Database Relationships

The main relationships are described below.

| Parent Table | Related Table | Relationship |
|---|---|---|
| Customers | SalesOrders | One-to-Many |
| SalesOrders | SalesOrderItems | One-to-Many |
| SalesOrders | SalesInvoices | One-to-Many |
| SalesOrders | Dispatches | One-to-Many |
| SalesInvoices | Payments | One-to-Many |
| Products | FinishedGoodsLedger | One-to-Many |
| RawMaterials | StockLedger | One-to-Many |
| BOM | BOMItems | One-to-Many |
| RawMaterials | BOMItems | One-to-Many |
| BOM | ProductionRuns | One-to-Many |
| ProductionRuns | ProductionMaterials | One-to-Many |
| ProductionRuns | ProductionExpenses | One-to-Many |
| ProductionRuns | FinishedGoodsLedger | One-to-Many |
| SalesOrders | SalesAuditLogs | One-to-Many |
| Users | SalesAuditLogs | One-to-Many |

---

## 5. Inventory Calculation

Inventory balances are calculated from ledger transactions.

### Raw Material Stock

```text
Closing Stock = Total Quantity In - Total Quantity Out
```

### Finished Goods Stock

```text
Closing Stock = Total Quantity In - Total Quantity Out
```

Incoming and outgoing transactions provide a traceable record of stock movements.

---

## 6. Production Variance Calculation

Production performance is measured using planned and actual output.

### Output Variance

```text
Output Variance = Actual Good Output - Planned Output
```

### Yield Variance Percentage

```text
Yield Variance % =
((Actual Good Output - Planned Output) / Planned Output) * 100
```

A negative result indicates production below the planned quantity.

---

## 7. Production Cost Calculation

Production cost includes material consumption and recorded production expenses.

### Raw Material Cost

```text
Raw Material Cost =
Sum of (Actual Material Quantity * Material Unit Cost)
```

### Total Production Cost

```text
Total Production Cost =
Raw Material Cost + Production Expenses
```

### Cost Per Good Unit

```text
Cost Per Good Unit =
Total Production Cost / Actual Good Output
```

The application uses decimal-based monetary fields to support financial calculations.

---

## 8. Data Integrity and Consistency

The database design uses relational constraints and transaction management to maintain consistency.

Key considerations include:

- Primary keys for record identification.
- Foreign keys for table relationships.
- Unique identifiers for relevant transaction references.
- Decimal-based fields for monetary values.
- Nullable user attribution for historical audit records.
- Database transactions for related inventory and production operations.

---

## 9. Conclusion

The PostgreSQL database provides a structured foundation for managing manufacturing and business transactions.

By maintaining related master records, transaction tables and inventory ledgers, ORDER TO AUDIT supports operational traceability, production monitoring, financial tracking and audit reporting.

**ORDER TO AUDIT**

*From Order Processing to Complete Business Traceability.*