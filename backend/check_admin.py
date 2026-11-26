from database import SessionLocal
from models import User
from security import verify_password

db = SessionLocal()

try:
    user = db.query(User).filter(
        User.email == "admin@orderaudit.com"
    ).first()

    if not user:
        print("ADMIN ACCOUNT NOT FOUND")
    else:
        print("Admin account found:", user.email)
        print("Role:", user.role)
        print("Active:", user.is_active)

        password = input("Enter the admin password to verify: ")

        if verify_password(password, user.hashed_password):
            print("PASSWORD VERIFICATION SUCCESSFUL")
        else:
            print("PASSWORD VERIFICATION FAILED")

finally:
    db.close()