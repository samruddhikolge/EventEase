
# Import FastAPI's TestClient to test our API without starting a server
from fastapi.testclient import TestClient

# Import our FastAPI application
from app.main import app

# Create a test client for sending HTTP requests
client = TestClient(app)


def test_register_new_user():
    """
    Test whether a new user can successfully register.

    Expected:
    - API should return HTTP 201 (Created).
    - User's name and email should be returned.
    - Password should never be returned in the response.
    """

    # Arrange: Prepare the registration details
    user_data = {
        "name": "Rahul",
        "email": "rahul@example.com",
        "password": "Rahul@123"
    }

    # Act: Send a POST request to the registration endpoint
    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    # Assert: Check whether registration was successful
    assert response.status_code == 201

    # Convert the JSON response into a Python dictionary
    result = response.json()

    # Verify that the correct user details are returned
    assert result["name"] == "Rahul"
    assert result["email"] == "rahul@example.com"

    # Verify that the password is not exposed
    assert "password" not in result
