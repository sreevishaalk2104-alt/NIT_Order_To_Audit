# ORDER TO AUDIT
### Integrated Manufacturing & Business Management System

An integrated manufacturing and business management platform designed to streamline business operations, manage production workflows, and improve financial and operational visibility through a centralized system.

---

## Overview

ORDER TO AUDIT is a full-stack business management application that connects essential manufacturing and business operations in one platform.

It provides an integrated workflow covering sales, procurement, inventory, production, dispatch, invoicing, payments, and audit reporting.

The system aims to improve operational transparency, maintain accurate records, and support better business decision-making.

## Key Features

### 1. Sales Order Management
- Create and manage sales orders.
- Track order information and approval workflows.
- Manage distributor and customer orders.

### 2. Procurement Management
- Manage purchase-related operations.
- Track procurement workflows.
- Maintain purchasing records.

### 3. Inventory Management
- Monitor stock information.
- Manage opening stock and finished goods.
- Support inventory visibility across operations.

### 4. Production Management
- Manage production workflows.
- Maintain Bill of Materials (BOM).
- Track planned versus actual production.
- Monitor production costing and expenses.

### 5. Dispatch Management
- Manage sales and distributor dispatch workflows.
- Track order fulfilment activities.

### 6. GST Invoice Management
- Generate invoice documents.
- Maintain sales and distributor invoice records.

### 7. Payment Management
- Record and track payment transactions.
- Monitor outstanding receivables.

### 8. Audit & Reporting
- Generate operational audit reports.
- Export business reports in CSV and Excel formats.
- Support production costing and variance analysis.

### 9. Authentication & Access Control
- JWT-based authentication.
- Role-Based Access Control (RBAC).
- Protected application access.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Authentication | JWT |
| Authorization | RBAC |
| Reporting | CSV, Excel |
| Version Control | Git & GitHub |

---

## Project Structure

```text
NIT_Order_To_Audit/
│
├── backend/
│   ├── reports/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── auth.py
│   ├── security.py
│   └── ...
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── documentation/
│   ├── DATABASE_DESIGN.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── TESTING_AND_VALIDATION.md
│   └── Create DEMO_VIDEO_SCRIPT.md
│
└── .gitignore
```

---

## Application Modules

| Module | Purpose |
|---|---|
| Dashboard | Business overview |
| Sales Orders | Sales order management |
| Purchases | Procurement operations |
| Inventory | Stock management |
| Production | Manufacturing operations |
| Dispatch | Order dispatch management |
| GST Invoices | Invoice generation |
| Payments | Payment tracking |
| Audit Reports | Business reporting and analysis |

---

## Documentation

Detailed project documentation is available in the `documentation/` directory.

- Database Design
- System Architecture
- Testing and Validation
- Demo Video Script

---

## Project Objectives

- Integrate manufacturing and business operations.
- Improve visibility across the order-to-audit workflow.
- Maintain structured operational records.
- Simplify production and inventory tracking.
- Support financial reporting and audit processes.

---

## Future Enhancements

- Advanced analytics and business intelligence dashboards.
- Enhanced reporting and visualization.
- Automated operational insights.
- Further workflow optimization.

---

## Author

**Sree Vishaal M.**

B.Tech – Information Technology

GitHub: [sree-vishaal](https://github.com/sreevishaalk2104-alt)

---

## License

No open-source license has currently been assigned to this repository.
