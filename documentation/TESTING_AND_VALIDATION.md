# ORDER TO AUDIT
## Testing and Validation Document

**Integrated Manufacturing & Business Management System**

*From Order Processing to Complete Business Traceability.*

---

## 1. Introduction

This document describes the testing and validation activities performed on ORDER TO AUDIT.

The application was tested using a benchmark food-manufacturing scenario covering sales, inventory, purchasing, production, dispatch, payments and audit reporting.

The objective was to verify the correctness of business operations, data consistency, role-based access and generated reports.

---

## 2. Testing Scope

The following application components were tested:

1. User Authentication
2. Role-Based Access Control
3. Sales Order Management
4. Order Approval
5. Inventory Management
6. Purchase Management
7. Production Management
8. Finished Goods Management
9. GST Invoice Generation
10. Dispatch Management
11. Payment Management
12. Audit Trail
13. CSV and Excel Report Generation

---

## 3. Authentication and Authorization Testing

| Test Case | Expected Result | Observed Result |
|---|---|---|
| Admin login | Successful authentication | Passed |
| Salesman login | Successful authentication | Passed |
| Production login | Successful authentication | Passed |
| Accountant login | Successful authentication | Passed |
| Salesman accessing Admin-only operation | Access denied | Passed |
| Accountant accessing restricted dashboard | Access denied | Passed |

The backend returned HTTP 403 for the tested unauthorized access attempts.

---

## 4. Sales Order Testing

The sales order workflow was tested using customer orders.

### Test Scenarios

- Customer order creation.
- Pending order verification.
- Admin order approval.
- Finished-goods availability validation.
- Partial approval and rejection handling.
- Sales audit record creation.

### Validation Result

A test order was created with one packet requested while finished-goods stock was zero.

The admin approval operation correctly rejected the order because no finished goods were available.

The audit trail recorded the rejection and identified the authenticated administrator.

**Result: Passed.**

---

## 5. Inventory Testing

Inventory balances were validated against the benchmark transactions.

### Raw Material Stock

| Material | Opening Stock | Total In | Total Out | Closing Stock |
|---|---:|---:|---:|---:|
| Cartons | 30 | 0 | 9 | 21 |
| Flour | 100 | 60 | 40 | 120 |
| Oil | 30 | 0 | 10.5 | 19.5 |
| Pouches | 500 | 0 | 194 | 306 |
| Spice | 5 | 0 | 1.2 | 3.8 |

### Finished Goods Stock

| Transaction | Quantity |
|---|---:|
| Opening Stock | 50 |
| Production Output | 188 |
| Retailer A Dispatch | -150 |
| Distributor B Dispatch | -88 |
| Closing Stock | 0 |

**Result: Passed.**

All benchmark closing stock values matched the generated stock report.

---

## 6. Purchase Testing

The benchmark included a flour purchase transaction.

| Parameter | Value |
|---|---:|
| Material | Flour |
| Purchased Quantity | 60 kg |
| Purchase Unit Cost | ₹45 |
| Opening Quantity | 100 kg |
| Total Available Quantity | 160 kg |

The purchase was reflected in the raw-material stock movement report.

**Result: Passed.**

---

## 7. Production Testing

Production was validated using the Murukku Standard Recipe.

### Production Benchmark

| Parameter | Value |
|---|---:|
| Planned Output | 200 packets |
| Actual Good Output | 188 packets |
| Output Variance | -12 packets |
| Yield Variance | -6% |
| Production Status | POSTED |

### Material Consumption

| Material | Planned Quantity | Actual Quantity |
|---|---:|---:|
| Flour | 40 kg | 40 kg |
| Oil | 10 kg | 10.5 kg |
| Spice | 1.2 kg | 1.2 kg |
| Pouches | 200 | 194 |
| Cartons | 10 | 9 |

The production records and inventory ledger movements were verified.

**Result: Passed.**

---

## 8. GST Invoice Testing

Two customer invoices were validated.

### Invoice 1 – Retailer A

| Parameter | Value |
|---|---:|
| State | Tamil Nadu |
| Taxable Amount | ₹7,500 |
| CGST | ₹187.50 |
| SGST | ₹187.50 |
| Invoice Total | ₹7,875 |

### Invoice 2 – Distributor B

| Parameter | Value |
|---|---:|
| State | Karnataka |
| Taxable Amount | ₹4,400 |
| IGST | ₹220 |
| Invoice Total | ₹4,620 |

### Invoice Validation

- Invoice records were retrieved successfully.
- Invoice details were available through the application.
- Both invoice PDFs were generated and downloaded.
- GST amounts matched the benchmark calculations.

**Result: Passed.**

---

## 9. Dispatch Testing

| Customer | Order Quantity | Dispatched Quantity |
|---|---:|---:|
| Retailer A | 150 | 150 |
| Distributor B | 120 | 88 |
| Total | 270 | 238 |

The Distributor B order had a remaining backorder of 32 packets.

Finished-goods stock movements reflected the dispatched quantities.

**Result: Passed.**

---

## 10. Payment and Receivables Testing

| Invoice | Invoice Amount | Payment Received | Outstanding |
|---|---:|---:|---:|
| INV-2026-001 | ₹7,875 | ₹4,000 | ₹3,875 |
| INV-2026-002 | ₹4,620 | ₹0 | ₹4,620 |
| Total | ₹12,495 | ₹4,000 | ₹8,495 |

The application correctly reflected the partially paid and unpaid invoice statuses.

**Result: Passed.**

---

## 11. Audit Trail Testing

Audit records were validated for order creation and approval actions.

The audit trail displayed:

- Order number.
- Action performed.
- Performing user, when attributed.
- Activity remarks.
- Attribution status.

Historical records with NULL user attribution were displayed as unattributed historical records instead of assigning an invented user identity.

A test order rejection was correctly recorded with the authenticated administrator's identity.

**Result: Passed.**

---

## 12. Production Costing Testing

Production costing was validated using actual material consumption and recorded production expenses.

| Cost Component | Amount |
|---|---:|
| Raw Material Cost | ₹4,054.80 |
| Labour Cost | ₹1,200 |
| Utilities Cost | ₹0 |
| Other Expenses | ₹600 |
| Total Production Cost | ₹5,854.80 |
| Cost Per Good Packet | ₹31.14 |

The costing report matched the benchmark values.

**Result: Passed.**

---

## 13. Report Generation Testing

The report-generation script was executed successfully.

The following CSV reports were generated:

1. Stock_Summary.csv
2. Sales_Register.csv
3. Production_Variance.csv
4. Receivables.csv
5. Production_Costing.csv

A consolidated Excel workbook was also generated:

`Complete_Audit_Reports.xlsx`

### Excel Workbook Validation

| Sheet | Validation Result |
|---|---|
| Stock Summary | Passed |
| Sales Register | Passed |
| Production Variance | Passed |
| Receivables | Passed |
| Production Costing | Passed |
| Audit Summary | Passed |

All six workbook sheets were opened and their benchmark figures were checked.

**Result: Passed.**

---

## 14. Overall Testing Summary

| Testing Area | Result |
|---|---|
| Authentication | Passed |
| Role-Based Access Control | Passed |
| Sales Order Management | Passed |
| Inventory Management | Passed |
| Purchase Management | Passed |
| Production Management | Passed |
| GST Invoice Generation | Passed |
| Dispatch Management | Passed |
| Payment Management | Passed |
| Audit Trail | Passed |
| Production Costing | Passed |
| CSV Report Generation | Passed |
| Excel Report Generation | Passed |

---

## 15. Conclusion

The ORDER TO AUDIT application was validated using a benchmark manufacturing and sales scenario.

The tested authentication, role-based access, sales operations, inventory movements, production records, GST calculations, dispatches, payment records, audit trail and generated reports matched the expected benchmark results.

The validation demonstrates the application's ability to connect manufacturing operations with financial tracking and audit reporting.

**ORDER TO AUDIT**

*From Order Processing to Complete Business Traceability.*