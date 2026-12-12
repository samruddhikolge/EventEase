
# SQLAlchemy imports for database configuration
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# SQLite database file will be created inside the backend folder
DATABASE_URL = "sqlite:///./event_booking.db"

# Create the database engine
# check_same_thread=False allows SQLite to work with FastAPI requests
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

# Create a session factory for database operations
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base class used by all database models
Base = declarative_base()


# Dependency that provides a database session to API endpoints
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        # Always close the session after the request
        db.close()
