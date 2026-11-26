# ORDER TO AUDIT
### Integrated Manufacturing & Business Management System

**From Order Processing to Complete Business Traceability.**

ORDER TO AUDIT is a full-stack business management application designed for small food manufacturers. It integrates sales, inventory, purchasing, production, dispatch, GST invoicing, payments, costing and audit reporting into a unified platform.

---

## 1. Project Overview

The system provides end-to-end business traceability, from customer order placement to production, dispatch and financial auditing.

### Key Objectives

- Manage customer orders and approval workflows.
- Maintain raw-material and finished-goods inventory.
- Track supplier purchases and material consumption.
- Manage BOM-based production operations.
- Compare planned and actual production output.
- Generate GST invoices and PDF documents.
- Track dispatches, payments and outstanding receivables.
- Calculate production costs and material variances.
- Generate audit reports in CSV and Excel formats.

---

## 2. User Roles

The application supports role-based access control.

| Role | Responsibilities |
|---|---|
| Admin | Administrative operations and order approvals |
| Salesman | Customer order creation and sales operations |
| Production Supervisor | Production runs, BOM and material consumption |
| Accountant / Auditor | Financial records and audit reports |
| Owner | Business oversight |

Access to protected screens and API operations is controlled by the authenticated user's role.

---

## 3. Core Modules

| Module | Description |
|---|---|
| Authentication | Secure login and JWT-based authentication |
| Dashboard | Business overview and operational statistics |
| Customer Management | Customer master records |
| Sales Orders | Order creation, approval and order tracking |
| Inventory | Raw-material and finished-goods stock management |
| Purchases | Supplier purchases and material receipts |
| Production | BOM-based production and material consumption |
| Dispatch | Finished-goods dispatch tracking |
| GST Invoices | GST invoice management and PDF generation |
| Payments | Payment tracking and receivables |
| Audit Reports | Business audit trail and operational reports |
| Report Exports | CSV and consolidated Excel exports |

---

## 4. Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy
- JWT Authentication
- ReportLab
- OpenPyXL

### Database
- PostgreSQL

---

## 5. Project Structure

```text
NIT_Order_To_Audit/
│
├── README.md
│
├── backend/
│   ├── reports/
│   │   ├── audit_reports.py
│   │   ├── production_costing.py
│   │   └── export_reports.py
│   │
│   ├── generated_invoices/
│   ├── generated_reports/
│   ├── database.py
│   ├── models.py
│   ├── sales_models.py
│   ├── main.py
│   └── .env
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── database/
│
└── documentation/
```

*Note: Supporting route modules and configuration files are omitted from this overview.*

---

## 6. Installation and Setup

### Prerequisites

Install the following:

- Python 3.13 or compatible Python 3 version
- Node.js and npm
- PostgreSQL
- Git (optional)

The following commands use Windows PowerShell.

### 6.1 Backend Setup

Navigate to the backend directory:

```powershell
cd backend
```

Create a virtual environment:

```powershell
python -m venv venv
```

Activate it:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install fastapi "uvicorn[standard]" sqlalchemy "psycopg[binary]" alembic "python-jose[cryptography]" "passlib[bcrypt]" python-multipart pydantic-settings reportlab openpyxl pandas python-dotenv
```

If required by the local Windows environment:

```powershell
$env:DISABLE_SQLALCHEMY_CEXT="1"
```

### 6.2 Environment Configuration

Create a `.env` file inside the backend directory.

```env
DATABASE_URL=postgresql+psycopg://YOUR_DB_USER:YOUR_DB_PASSWORD@localhost:5432/order_to_audit
SECRET_KEY=YOUR_LONG_RANDOM_SECRET_KEY
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Replace the placeholders with your actual local PostgreSQL credentials and a secure secret key.

**Important:** Never upload `.env` or expose database credentials and authentication secrets on GitHub.

### 6.3 Database Setup

1. Start the PostgreSQL service.
2. Create the database `order_to_audit`.
3. Configure the database connection in `.env`.
4. Apply the project's existing database schema setup.
5. Load benchmark data using the project's seed scripts when preparing a fresh database.

Do not rerun table creation or seed scripts against an existing database containing benchmark data unless intentionally resetting it.

### 6.4 Start the Backend

From the backend directory:

```powershell
python -m uvicorn main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

---

## 7. Frontend Setup

Open a second terminal.

Navigate to the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

Keep both backend and frontend terminals running while using the application.

---

## 8. Business Workflow

The application supports the following business workflow:

1. Salesman creates a customer order.
2. Admin reviews and approves the order.
3. System checks finished-goods availability.
4. Approved quantities are processed, with partial approvals or backorders where required.
5. GST invoices are generated.
6. Dispatch records are maintained.
7. Inventory movements are tracked through stock ledgers.
8. Production is recorded against the Bill of Materials.
9. Actual material consumption and production output are recorded.
10. Planned-versus-actual production variance is calculated.
11. Production costs are calculated using material consumption and recorded expenses.
12. Payments and outstanding receivables are monitored.
13. Audit reports provide business traceability.

---

## 9. Reports and Exports

The report-generation script is located at:

```text
backend/reports/export_reports.py
```

Run the script from the backend directory:

```powershell
python reports/export_reports.py
```

Generated reports are stored in:

```text
backend/generated_reports/
```

### Generated CSV Reports

- Stock_Summary.csv
- Sales_Register.csv
- Production_Variance.csv
- Receivables.csv
- Production_Costing.csv

### Consolidated Excel Report

`Complete_Audit_Reports.xlsx`

The workbook contains six sheets:

1. Stock Summary
2. Sales Register
3. Production Variance
4. Receivables
5. Production Costing
6. Audit Summary

### GST Invoice PDFs

Generated invoice PDFs are stored in:

```text
backend/generated_invoices/
```

---

## 10. Benchmark Scenario and Validation

The application was tested using a sample food-manufacturing business scenario.

### Production Benchmark

| Parameter | Value |
|---|---:|
| Planned Production | 200 packets |
| Actual Good Output | 188 packets |
| Output Variance | -12 packets |
| Yield Variance | -6% |

### Sales Benchmark

| Customer | Order Quantity | Dispatched Quantity |
|---|---:|---:|
| Retailer A | 150 | 150 |
| Distributor B | 120 | 88 |
| Total | 270 | 238 |

The remaining 32 packets for Distributor B are backordered.

### Financial Benchmark

| Parameter | Value |
|---|---:|
| Total Invoice Value | ₹12,495 |
| Payments Received | ₹4,000 |
| Outstanding Receivables | ₹8,495 |
| Raw Material Cost | ₹4,054.80 |
| Labour Cost | ₹1,200 |
| Other Production Expenses | ₹600 |
| Total Production Cost | ₹5,854.80 |
| Cost Per Good Packet | ₹31.14 |

### Closing Inventory

| Material | Closing Stock |
|---|---:|
| Flour | 120 kg |
| Oil | 19.5 L |
| Spice | 3.8 kg |
| Pouches | 306 pieces |
| Cartons | 21 pieces |
| Finished Goods | 0 packets |

**Validation Result:** All five CSV reports and all six sheets in the consolidated Excel workbook were generated and their benchmark figures were verified against the development database.

*These figures represent the validated development benchmark, not live production data.*

---

## 11. Security and Deployment Considerations

Before public or production deployment:

- Use strong and unique secret keys.
- Protect database credentials and environment variables.
- Configure HTTPS.
- Review role-based access permissions.
- Disable development reload settings.
- Configure production database backups.
- Validate invoice numbering and GST calculations.
- Verify audit-log attribution.
- Test invoice cancellation and credit-note workflows.
- Secure generated PDF and Excel files.
- Perform end-to-end testing using a separate test database.

---

## 12. Future Enhancements

Potential improvements include:

- Advanced business analytics dashboard.
- Automated low-stock notifications.
- Supplier performance analytics.
- Advanced production forecasting.
- Automated monthly audit scheduling.
- Enhanced financial and profitability reports.
- Production deployment with secure cloud infrastructure.

---

## Project Identity

**ORDER TO AUDIT**

*Integrated Manufacturing & Business Management System*

**From Order Processing to Complete Business Traceability.**