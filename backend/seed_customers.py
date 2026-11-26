from database import SessionLocal
from models import Customer


CUSTOMERS = [
    {
        "customer_name": "Retailer A",
        "customer_type": "RETAILER",
        "state": "Tamil Nadu",
        "gst_number": None,
        "phone": None,
        "address": "Tamil Nadu, India"
    },
    {
        "customer_name": "Distributor B",
        "customer_type": "DISTRIBUTOR",
        "state": "Karnataka",
        "gst_number": None,
        "phone": None,
        "address": "Karnataka, India"
    }
]


def seed_customers():

    db = SessionLocal()

    try:
        for customer_data in CUSTOMERS:

            existing_customer = db.query(Customer).filter(
                Customer.customer_name == customer_data["customer_name"]
            ).first()

            if existing_customer:
                print(
                    f'{customer_data["customer_name"]} already exists.'
                )
                continue

            customer = Customer(**customer_data)

            db.add(customer)

            print(
                f'{customer_data["customer_name"]} added successfully.'
            )

        db.commit()

        print("\nCustomer master data seeded successfully!")

    except Exception as error:
        db.rollback()
        print("Error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    seed_customers()