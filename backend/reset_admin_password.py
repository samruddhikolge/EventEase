
from getpass import getpass

from app.database import SessionLocal
from app.models.user import User
from pwdlib import PasswordHash


# Use the same password hashing method as the application.
password_hash = PasswordHash.recommended()

db = SessionLocal()

try:
    # Find the admin account.
    admin = db.query(User).filter(
        User.email == "admin@eventease.com"
    ).first()

    if not admin:
        print("Admin account not found!")
    else:
        # Ask for a new password securely.
        new_password = getpass("Enter your new admin password: ")
        confirm_password = getpass("Confirm your new password: ")

        if len(new_password) < 8:
            print("Password must contain at least 8 characters.")

        elif new_password != confirm_password:
            print("Passwords do not match!")

        else:
            # Hash and save the new password.
            admin.hashed_password = password_hash.hash(new_password)
            db.commit()

            print("\nAdmin password reset successfully!")
            print("Email: admin@eventease.com")
            print("You can now log in with your new password.")

finally:
    db.close()
