from database import SessionLocal
from models import User
from security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        admin_email = "admin@orderaudit.com"

        # Check whether the admin already exists
        existing_admin = db.query(User).filter(
            User.email == admin_email
        ).first()

        if existing_admin:
            print("Admin account already exists!")
            return

        admin = User(
            full_name="System Administrator",
            email=admin_email,
            hashed_password=hash_password("Admin@2026Secure"),
            role="ADMIN",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("Admin account created successfully!")
        print("Email:", admin_email)
        print("Role: ADMIN")

    except Exception as error:
        db.rollback()
        print("Error creating admin:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()