
"""Create the initial administrator account."""

from getpass import getpass

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Operator
from app.services.security import hash_password


def main():
    print("\n=== Create Administrator Account ===\n")

    email = input("Administrator email: ").strip().lower()

    if not email:
        print("Error: Email cannot be empty.")
        return

    password = getpass("Administrator password: ")
    confirm_password = getpass("Confirm password: ")

    if not password:
        print("Error: Password cannot be empty.")
        return

    if password != confirm_password:
        print("Error: Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing = db.execute(
            select(Operator).where(Operator.email == email)
        ).scalar_one_or_none()

        if existing:
            print(f"An account already exists for {email}.")
            return

        admin = Operator(
            email=email,
            password_hash=hash_password(password),
            role="ADMIN",
            is_active=True,
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdministrator created successfully!")
        print(f"ID: {admin.id}")
        print(f"Email: {admin.email}")
        print(f"Role: {admin.role}")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()
