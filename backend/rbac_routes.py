from fastapi import APIRouter, Depends

from auth import require_roles
from models import User

router = APIRouter(
    prefix="/rbac",
    tags=["Role-Based Access Control"]
)


# ==========================================
# ADMIN-ONLY ENDPOINT
# ==========================================

@router.get("/admin")
def admin_dashboard(
    current_user: User = Depends(require_roles("ADMIN"))
):
    return {
        "message": "Welcome to the Admin Dashboard",
        "user": current_user.full_name,
        "role": current_user.role
    }


# ==========================================
# SALESMAN-ONLY ENDPOINT
# ==========================================

@router.get("/salesman")
def salesman_dashboard(
    current_user: User = Depends(require_roles("SALESMAN"))
):
    return {
        "message": "Welcome to the Salesman Dashboard",
        "user": current_user.full_name,
        "role": current_user.role
    }


# ==========================================
# PRODUCTION-ONLY ENDPOINT
# ==========================================

@router.get("/production")
def production_dashboard(
    current_user: User = Depends(require_roles("PRODUCTION"))
):
    return {
        "message": "Welcome to the Production Dashboard",
        "user": current_user.full_name,
        "role": current_user.role
    }


# ==========================================
# ACCOUNTANT-ONLY ENDPOINT
# ==========================================

@router.get("/accountant")
def accountant_dashboard(
    current_user: User = Depends(require_roles("ACCOUNTANT"))
):
    return {
        "message": "Welcome to the Accountant Dashboard",
        "user": current_user.full_name,
        "role": current_user.role
    }