
# Import SQLAlchemy column types
from sqlalchemy import Column, Integer, String

# Import the common database Base class
from app.database import Base


# User database table
class User(Base):

    __tablename__ = "users"

    # Unique ID for each user
    id = Column(Integer, primary_key=True, index=True)

    # User's full name
    name = Column(String(100), nullable=False)

    # Email must be unique for every account
    email = Column(String(255), unique=True, index=True, nullable=False)

    # Store the hashed password, never the original password
    hashed_password = Column(String(255), nullable=False)

    # Default role is normal user
    role = Column(String(20), default="user", nullable=False)
