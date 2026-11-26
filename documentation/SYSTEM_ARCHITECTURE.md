# ORDER TO AUDIT
## System Architecture Document

**Integrated Manufacturing & Business Management System**

*From Order Processing to Complete Business Traceability.*

---

## 1. Introduction

ORDER TO AUDIT is a full-stack manufacturing and business management application designed to integrate business operations within a small food manufacturing organization.

The system follows a client-server architecture consisting of three primary layers:

- Presentation Layer – React frontend.
- Application Layer – FastAPI backend.
- Data Layer – PostgreSQL database.

These layers work together to manage business transactions, inventory movements, production activities and financial records.

---

## 2. High-Level Architecture

```text
             USERS
               |
               v
      +-------------------+
      |   REACT FRONTEND  |
      |                   |
      | Dashboard         |
      | Sales Orders      |
      | Inventory         |
      | Purchases         |
      | Production        |
      | Dispatch          |
      | GST Invoices      |
      | Payments          |
      | Audit Reports     |
      +-------------------+
               |
               | HTTP / REST API
               | JSON / JWT
               v
      +-------------------+
      |   FASTAPI BACKEND |
      |                   |
      | Authentication   |
      | Role Management   |
      | Sales Management  |
      | Inventory Logic   |
      | Purchase Logic    |
      | Production Logic  |
      | Invoice Services  |
      | Payment Services  |
      | Audit Services    |
      +-------------------+
               |
               | SQLAlchemy ORM
               v
      +-------------------+
      |   POSTGRESQL DB   |
      |                   |
      | Users             |
      | Customers         |
      | Products          |
      | Inventory Ledgers |
      | Purchases         |
      | Production        |
      | Sales Orders      |
      | Invoices          |
      | Dispatches        |
      | Payments          |
      | Audit Logs        |
      +-------------------+

               |
               v
      +-------------------+
      | REPORT GENERATION |
      |                   |
      | CSV Reports       |
      | Excel Reports     |
      | Invoice PDFs      |
      +-------------------+
```

---

## 3. Presentation Layer – Frontend

The frontend is developed using React and Vite.

It provides an interactive interface for users to access business operations.

### Main Components

| Component | Responsibility |
|---|---|
| Login | User authentication |
| Dashboard | Business overview |
| Sales Orders | Order creation and management |
| Inventory | Stock monitoring |
| Purchases | Purchase tracking |
| Production | Production management |
| Dispatch | Dispatch tracking |
| GST Invoices | Invoice management |
| Payments | Payment monitoring |
| Audit Reports | Business reporting |

### Frontend Technologies

- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React

Axios communicates with the backend REST APIs. Protected requests include the JWT access token.

---

## 4. Application Layer – Backend

The backend is developed using FastAPI and Python.

It handles business logic, authentication, authorization, database operations and report generation.

### Backend Responsibilities

**Authentication and Authorization**
- User login.
- JWT token generation and validation.
- Role-based access control.

**Sales Management**
- Customer order creation.
- Order approval.
- Partial approval and rejection handling.
- Sales audit logging.

**Inventory Management**
- Raw-material stock tracking.
- Finished-goods stock tracking.
- Stock movement records.

**Purchase Management**
- Supplier purchase records.
- Raw-material purchase entries.

**Production Management**
- Bill of Materials management.
- Production run creation.
- Actual material consumption.
- Production output recording.
- Planned-versus-actual variance calculation.

**Financial Management**
- GST invoice generation.
- Dispatch tracking.
- Payment recording.
- Outstanding receivables.
- Production costing.

**Reporting**
- Audit reports.
- CSV exports.
- Consolidated Excel workbook.
- Invoice PDF generation.

---

## 5. Data Layer – PostgreSQL

PostgreSQL is used as the primary relational database.

SQLAlchemy provides ORM-based interaction between the backend application and database.

### Main Data Entities

| Entity | Purpose |
|---|---|
| User | Application users and roles |
| Customer | Customer master information |
| Product | Finished product details |
| RawMaterial | Raw-material master |
| StockLedger | Raw-material stock movements |
| Supplier | Supplier information |
| Purchase | Purchase transactions |
| PurchaseItem | Purchased material details |
| BOM | Production recipe |
| BOMItem | BOM material requirements |
| ProductionRun | Production batch records |
| ProductionMaterial | Actual material consumption |
| ProductionExpense | Production expenses |
| FinishedGoodsLedger | Finished-goods stock movements |
| SalesOrder | Customer orders |
| SalesOrderItem | Ordered product details |
| SalesInvoice | GST invoice records |
| Dispatch | Dispatch transactions |
| Payment | Customer payment records |
| SalesAuditLog | Sales activity audit records |

---

## 6. Authentication and Security Architecture

The application uses JWT-based authentication.

### Authentication Flow

1. User enters email and password.
2. Frontend sends login credentials to the backend.
3. Backend validates the credentials.
4. Backend generates a JWT access token.
5. Frontend stores the token for the current session.
6. Protected API requests include the token.
7. Backend validates the token and checks user permissions.
8. Authorized requests are processed.

### Role-Based Access Control

The system supports the following roles:

- ADMIN
- SALESMAN
- PRODUCTION
- ACCOUNTANT
- OWNER

Access to protected operations is determined by role permissions configured in the backend.

---

## 7. Core Business Data Flow

### 7.1 Sales and Dispatch Flow

```text
Customer Order
      |
      v
Order Verification
      |
      v
Admin Approval
      |
      v
Finished Goods Availability
      |
      v
Approved Quantity
      |
      v
GST Invoice
      |
      v
Dispatch
      |
      v
Finished Goods Stock Update
      |
      v
Payment Tracking
      |
      v
Receivables Report
```

### 7.2 Purchase and Inventory Flow

```text
Supplier Purchase
      |
      v
Purchase Record
      |
      v
Raw Material Receipt
      |
      v
Stock Ledger Entry
      |
      v
Available Raw Material Stock
```

### 7.3 Production Flow

```text
Bill of Materials
      |
      v
Production Planning
      |
      v
Production Run
      |
      v
Actual Material Consumption
      |
      v
Raw Material Stock Update
      |
      v
Actual Good Production Output
      |
      v
Finished Goods Stock Update
      |
      v
Production Variance
      |
      v
Production Costing
```

---

## 8. Reporting Architecture

The reporting module retrieves information from the PostgreSQL database and generates downloadable reports.

### Supported Reports

1. Stock Summary
2. Sales Register
3. Production Variance
4. Receivables
5. Production Costing
6. Audit Summary

### Output Formats

| Format | Purpose |
|---|---|
| CSV | Individual report exports |
| XLSX | Consolidated audit workbook |
| PDF | GST invoice documents |

OpenPyXL is used for Excel workbook generation, and ReportLab is used for PDF generation.

---

## 9. Technology Summary

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| API Communication | Axios |
| Backend | Python FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Authentication | JWT |
| PDF Generation | ReportLab |
| Excel Generation | OpenPyXL |
| Reporting | CSV / XLSX |

---

## 10. Conclusion

ORDER TO AUDIT integrates manufacturing and business management operations through a layered full-stack architecture.

The architecture connects frontend user interactions, backend business logic and relational database operations to provide structured order management, inventory tracking, production monitoring, financial visibility and audit reporting.

**ORDER TO AUDIT**

*From Order Processing to Complete Business Traceability.*