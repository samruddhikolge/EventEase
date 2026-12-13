
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI
from app.auth_dependencies import get_current_user
from app.main import app
from app.models.user import User
from fastapi.testclient import TestClient
from app.models.event import Event


def test_admin_can_create_event(client):
    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    app.dependency_overrides[get_current_user] = lambda: admin

    event_data = {
        "name": "Python Developer Conference",
        "event_code": "PYCONF2027",
        "description": "A Python technology conference",
        "venue": "Pune Convention Centre",
        "event_date": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": 500,
        "total_seats": 100
    }

    try:
        response = client.post("/api/events", json=event_data)
        assert response.status_code == 201
        assert response.json()["event_code"] == "PYCONF2027"
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_normal_user_cannot_create_event(client):
    normal_user = User(
        id=2,
        name="Rahul",
        email="rahul@example.com",
        hashed_password="test_hash",
        role="user"
    )

    app.dependency_overrides[get_current_user] = lambda: normal_user

    event_data = {
        "name": "Music Festival",
        "event_code": "MUSIC2027",
        "description": "Live music event",
        "venue": "Pune",
        "event_date": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": 500,
        "total_seats": 100
    }

    try:
        response = client.post("/api/events", json=event_data)
        assert response.status_code == 403
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_event_rejects_invalid_ticket_price(client):
    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    app.dependency_overrides[get_current_user] = lambda: admin

    event_data = {
        "name": "Music Festival",
        "event_code": "MUSIC2028",
        "description": "Live music event",
        "venue": "Pune",
        "event_date": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": -100,
        "total_seats": 100
    }

    try:
        response = client.post("/api/events", json=event_data)
        assert response.status_code == 422
    finally:
        app.dependency_overrides.pop(get_current_user, None)

 #SEARCHING AND VIEWING THE EVENTS

def test_view_all_upcoming_events(client):
    response = client.get("/api/events")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_search_events_by_name(client):
    response = client.get(
        "/api/events/search",
        params={"q": "Python"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_search_events_by_venue(client):
    response = client.get(
        "/api/events/search",
        params={"q": "Pune"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)

    #FOR UPDATING

def create_test_event(client):
    """Create an event as admin for update tests."""

    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    app.dependency_overrides[get_current_user] = lambda: admin

    event_data = {
        "name": "Original Concert",
        "event_code": "CONCERT100",
        "description": "Original description",
        "venue": "Pune",
        "event_date": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": 500,
        "total_seats": 100
    }

    response = client.post("/api/events", json=event_data)
    assert response.status_code == 201

    return response.json()["id"]


def test_admin_can_update_event(client):
    event_id = create_test_event(client)

    updated_data = {
        "name": "Updated Concert",
        "event_code": "CONCERT100",
        "description": "Updated description",
        "venue": "Mumbai",
        "event_date": (
            datetime.now(timezone.utc) + timedelta(days=45)
        ).isoformat(),
        "ticket_price": 700,
        "total_seats": 120
    }

    response = client.put(
        f"/api/events/{event_id}",
        json=updated_data
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Concert"
    assert response.json()["ticket_price"] == 700


def test_normal_user_cannot_update_event(client):
    event_id = create_test_event(client)

    normal_user = User(
        id=2,
        name="Rahul",
        email="rahul@example.com",
        hashed_password="test_hash",
        role="user"
    )

    app.dependency_overrides[get_current_user] = lambda: normal_user

    try:
        response = client.put(
            f"/api/events/{event_id}",
            json={
                "name": "Unauthorized Update",
                "event_code": "CONCERT100",
                "description": "Test",
                "venue": "Pune",
                "event_date": (
                    datetime.now(timezone.utc) + timedelta(days=40)
                ).isoformat(),
                "ticket_price": 500,
                "total_seats": 100
            }
        )

        assert response.status_code == 403

    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_update_nonexistent_event(client):
    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    app.dependency_overrides[get_current_user] = lambda: admin

    try:
        response = client.put(
            "/api/events/9999",
            json={
                "name": "New Concert",
                "event_code": "NEW999",
                "description": "Test",
                "venue": "Pune",
                "event_date": (
                    datetime.now(timezone.utc) + timedelta(days=30)
                ).isoformat(),
                "ticket_price": 500,
                "total_seats": 100
            }
        )

        assert response.status_code == 404

    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_update_event_rejects_invalid_price(client):
    event_id = create_test_event(client)

    updated_data = {
        "name": "Updated Concert",
        "event_code": "CONCERT100",
        "description": "Test",
        "venue": "Pune",
        "event_date": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": -100,
        "total_seats": 100
    }

    response = client.put(
        f"/api/events/{event_id}",
        json=updated_data
    )

    assert response.status_code == 422

#DELETING 

def test_admin_can_delete_event(client):
    event_id = create_test_event(client)

    response = client.delete(f"/api/events/{event_id}")

    assert response.status_code == 200
    assert response.json()["message"] == "Event deleted successfully"


def test_normal_user_cannot_delete_event(client):
    event_id = create_test_event(client)

    normal_user = User(
        id=2,
        name="Rahul",
        email="rahul@example.com",
        hashed_password="test_hash",
        role="user"
    )

    app.dependency_overrides[get_current_user] = lambda: normal_user

    try:
        response = client.delete(f"/api/events/{event_id}")
        assert response.status_code == 403
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_delete_nonexistent_event(client):
    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    app.dependency_overrides[get_current_user] = lambda: admin

    try:
        response = client.delete("/api/events/9999")
        assert response.status_code == 404
    finally:
        app.dependency_overrides.pop(get_current_user, None)

        #TO ADD SEATS TO AN EVENT

def test_admin_can_add_seats(client):
    event_id = create_test_event(client)

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50}
    )

    assert response.status_code == 200
    assert response.json()["total_seats"] == 150
    assert response.json()["available_seats"] == 150


def test_normal_user_cannot_add_seats(client):
    event_id = create_test_event(client)

    normal_user = User(
        id=2,
        name="Rahul",
        email="rahul@example.com",
        hashed_password="test_hash",
        role="user"
    )

    app.dependency_overrides[get_current_user] = lambda: normal_user

    try:
        response = client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": 50}
        )

        assert response.status_code == 403
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_add_seats_rejects_zero_or_negative(client):
    event_id = create_test_event(client)

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 0}
    )

    assert response.status_code == 422


def test_add_seats_for_nonexistent_event(client):
    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    app.dependency_overrides[get_current_user] = lambda: admin

    try:
        response = client.post(
            "/api/events/9999/add-seats",
            json={"seats": 50}
        )

        assert response.status_code == 404
    finally:
        app.dependency_overrides.pop(get_current_user, None)

