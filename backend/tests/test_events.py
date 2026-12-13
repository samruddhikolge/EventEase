
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI
from app.auth_dependencies import get_current_user
from app.main import app
from app.models.user import User
from fastapi.testclient import TestClient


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
