from getpass import getpass

from database import SessionLocal
from models import User
from security import hash_password


USERS = [
    {
        "full_name": "Sales Executive",
        "email": "salesman@orderaudit.com",
        "role": "SALESMAN"
    },
    {
        "full_name": "Production Supervisor",
        "email": "production@orderaudit.com",
        "role": "PRODUCTION"
    },
    {
        "full_name": "Company Accountant",
        "email": "accountant@orderaudit.com",
        "role": "ACCOUNTANT"
    }
]


def create_role_users():

    db = SessionLocal()

    try:
        for user_data in USERS:

            existing_user = db.query(User).filter(
                User.email == user_data["email"]
            ).first()

            if existing_user:
                print(
                    f"Account already exists: {user_data['email']}"
                )
                continue

            print("\nCreating:", user_data["role"])

            password = getpass(
                f"Enter password for {user_data['email']}: "
            )

            confirm_password = getpass(
                "Confirm password: "
            )

            if password != confirm_password:
                print("Passwords do not match. Skipping account.")
                continue

            if len(password) < 8:
                print("Password must contain at least 8 characters.")
                continue

            user = User(
                full_name=user_data["full_name"],
                email=user_data["email"],
                hashed_password=hash_password(password),
                role=user_data["role"],
                is_active=True
            )

            db.add(user)
            db.commit()

            print(
                f"Successfully created: {user_data['email']}"
            )

        print("\nUSER ACCOUNT SETUP COMPLETED!")

    except Exception as error:
        db.rollback()
        print("Error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_role_users()