
from app.database import SessionLocal
from app.models.user import User

db = SessionLocal()

try:
    email = "admin@eventease.com"

    user = db.query(User).filter(
        User.email == email
    ).first()

    if user is None:
        print("User not found. Register first.")
    else:
        user.role = "admin"
        db.commit()

        print("Admin role assigned successfully!")
        print("Email:", user.email)
        print("Role:", user.role)

finally:
    db.close()
