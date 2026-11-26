from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Authentication & Security
from auth import router as auth_router
from rbac_routes import router as rbac_router

# Dashboard
from dashboard_routes import router as dashboard_router

# Customer Management
from customer_routes import router as customer_router

# Inventory Management
from inventory_routes import router as inventory_router

# Purchase Management
from purchase_routes import router as purchase_router

# Production Management
from production_routes import router as production_router

# Production Reports
from reports.production_routes import (
    router as production_reports_router
)

# Sales Management
from sales_routes import router as sales_router

# GST Invoice Management
from invoice_routes import router as invoice_router

# Payment Management
from payment_routes import router as payment_router

# Audit Management
from audit_routes import router as audit_router

# Dispatch Management
from dispatch_routes import router as dispatch_router


app = FastAPI(
    title="Order to Audit System",
    description=(
        "Integrated Manufacturing & Business Management System "
        "for a Food Manufacturing Business."
    ),
    version="1.6.0"
)


# CORS Configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register all routers
app.include_router(auth_router)
app.include_router(rbac_router)
app.include_router(dashboard_router)
app.include_router(customer_router)
app.include_router(inventory_router)
app.include_router(purchase_router)
app.include_router(production_router)
app.include_router(production_reports_router)
app.include_router(sales_router)
app.include_router(invoice_router)
app.include_router(payment_router)
app.include_router(audit_router)
app.include_router(dispatch_router)


@app.get("/")
def home():
    return {
        "message": "Order to Audit System is running!",
        "status": "success",
        "version": "1.6.0"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Order to Audit System"
    }


@app.get("/api/info")
def application_info():
    return {
        "application": "Order to Audit System",
        "version": "1.6.0",
        "modules": [
            "Authentication",
            "Role-Based Access Control",
            "Dashboard",
            "Customer Management",
            "Inventory Management",
            "Purchase Management",
            "Production Management",
            "Production Variance Reports",
            "Sales Management",
            "Dispatch Management",
            "GST Invoice Management",
            "Payment Management",
            "Audit Management"
        ],
        "status": "operational"
    }