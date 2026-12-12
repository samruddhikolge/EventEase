
# Import the registration API test client fixture through pytest
# The client fixture is defined in conftest.py
from jose import jwt
from datetime import datetime, timedelta, timezone
from app.config import settings

def test_register_new_user(client):
    """
    Test successful registration of a new user.

    Expected:
    - HTTP status code should be 201.
    - User details should be returned.
    - Password should not be exposed.
    """

    # Arrange: Prepare user registration details
    user_data = {
        "name": "Rahul",
        "email": "rahul@example.com",
        "password": "Rahul@123"
    }

    # Act: Send a registration request
    response = client.post(
        "/api/auth/register",
        json=user_data
    )

    # Assert: Check successful registration
    assert response.status_code == 201

    # Read the response JSON
    result = response.json()

    # Verify returned user information
    assert result["name"] == "Rahul"
    assert result["email"] == "rahul@example.com"

    # Ensure the password is not returned
    assert "password" not in result


def test_register_duplicate_email(client):
    """
    Test whether duplicate email registration is rejected.

    Expected:
    - First registration should succeed.
    - Second registration with the same email should fail.
    - API should return HTTP 409.
    """

    # Arrange: Prepare user details
    user_data = {
        "name": "Priya",
        "email": "priya_duplicate@example.com",
        "password": "Priya@123"
    }

    # Act: Register the user for the first time
    first_response = client.post(
        "/api/auth/register",
        json=user_data
    )

    # Assert: First registration should succeed
    assert first_response.status_code == 201

    # Act: Register again using the same email
    second_response = client.post(
        "/api/auth/register",
        json=user_data
    )

    # Assert: Duplicate registration should be rejected
    assert second_response.status_code == 409

    # Verify the error message
    assert second_response.json()["detail"] == "Email already registered"

#LOGIN PAGE :

def test_login_with_valid_credentials(client):
    # First, register a user
    user_data = {
        "name": "Rahul",
        "email": "rahul_login@example.com",
        "password": "Rahul@123"
    }

    register_response = client.post(
        "/api/auth/register",
        json=user_data
    )
    assert register_response.status_code == 201

    # Now, try logging in
    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "rahul_login@example.com",
            "password": "Rahul@123"
        }
    )

    assert login_response.status_code == 200
    assert "access_token" in login_response.json()
    assert login_response.json()["token_type"] == "bearer"


def test_login_with_wrong_password(client):
    # Register a user first
    user_data = {
        "name": "Priya",
        "email": "priya_login@example.com",
        "password": "Priya@123"
    }

    client.post("/api/auth/register", json=user_data)

    # Try logging in with an incorrect password
    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "priya_login@example.com",
            "password": "WrongPassword123"
        }
    )

    assert login_response.status_code == 401
    assert login_response.json()["detail"] == "Invalid email or password"

    #JWT AUTHENCATION




def test_access_protected_route_with_valid_token(client):
    # Register a user
    user_data = {
        "name": "Amit",
        "email": "amit_token@example.com",
        "password": "Amit@123"
    }

    client.post("/api/auth/register", json=user_data)

    # Login and obtain JWT
    login_response = client.post(
        "/api/auth/login",
        json={
            "email": user_data["email"],
            "password": user_data["password"]
        }
    )

    token = login_response.json()["access_token"]

    # Access a protected endpoint (not implemented yet)
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert response.json()["email"] == user_data["email"]


def test_access_protected_route_without_token(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_access_protected_route_with_invalid_token(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"}
    )

    assert response.status_code == 401


def test_access_protected_route_with_expired_token(client):
    expired_payload = {
        "sub": "1",
        "role": "user",
        "exp": datetime.now(timezone.utc) - timedelta(minutes=5)
    }

    """expired_token = jwt.encode(
        expired_payload,
        "replace-with-your-test-secret",
        algorithm="HS256"
    )"""""
    expired_token = jwt.encode(
    expired_payload,
    settings.SECRET_KEY,
    algorithm=settings.ALGORITHM
)

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"}
    )

    assert response.status_code == 401

