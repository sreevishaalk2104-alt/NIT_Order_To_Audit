from database import SessionLocal
from models import User


def verify_users():
    db = SessionLocal()

    try:
        users = db.query(User).order_by(User.id).all()

        print("\n========== REGISTERED USERS ==========\n")

        for user in users:
            print(f"ID       : {user.id}")
            print(f"Name     : {user.full_name}")
            print(f"Email    : {user.email}")
            print(f"Role     : {user.role}")
            print(f"Active   : {user.is_active}")
            print("--------------------------------------")

        print(f"\nTotal registered users: {len(users)}")

    except Exception as error:
        print("Verification failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    verify_users()