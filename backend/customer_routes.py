import models

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Customer
from auth import get_current_user, require_roles

router = APIRouter(
    prefix="/customers",
    tags=["Customer Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("")
def get_customers(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("ADMIN", "ACCOUNTANT", "SALESMAN")
    )
):
    customers = (
        db.query(Customer)
        .filter(Customer.is_active == True)
        .order_by(Customer.id.asc())
        .all()
    )

    return {
        "total_customers": len(customers),
        "customers": [
            {
                "id": customer.id,
                "customer_name": customer.customer_name,
                "customer_type": customer.customer_type,
                "state": customer.state,
                "gst_number": customer.gst_number,
                "phone": customer.phone,
                "address": customer.address,
                "is_active": customer.is_active
            }
            for customer in customers
        ]
    }