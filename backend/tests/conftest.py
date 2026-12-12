
# Import pytest for creating reusable test fixtures
import pytest

# Import SQLAlchemy database utilities
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Import FastAPI test client
from fastapi.testclient import TestClient

# Import database configuration
from app.database import Base, get_db

# Import application and database models
from app.main import app
from app.models.user import User


@pytest.fixture
def client():
    """
    Create a fresh temporary database for each test.

    This prevents test data from previous runs
    from affecting the next test.
    """

    # Create an in-memory SQLite database
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    # Create a session factory for the test database
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine
    )

    # Create all database tables
    Base.metadata.create_all(bind=test_engine)

    # Override the production database dependency
    def override_get_db():
        db = TestingSessionLocal()

        try:
            yield db
        finally:
            db.close()

    # Tell FastAPI to use our temporary database
    app.dependency_overrides[get_db] = override_get_db

    # Create a test client and execute the test
    with TestClient(app) as test_client:
        yield test_client

    # Remove dependency overrides after testing
    app.dependency_overrides.clear()

    # Delete all temporary database tables
    Base.metadata.drop_all(bind=test_engine)

    # Close the test database connection
    test_engine.dispose()
