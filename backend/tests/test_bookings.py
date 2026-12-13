
from datetime import datetime, timedelta, timezone

from app.main import app
from app.auth_dependencies import get_current_user
from app.models.user import User
from app.models.event import Event


def create_booking_test_event(db):
    event = Event(
        name="Test Concert",
        event_code="BOOK100",
        description="Booking test",
        venue="Pune",
        event_date=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=500,
        total_seats=100,
        available_seats=100
    )

    db.add(event)
    db.commit()
    db.refresh(event)

    return event


def test_user_can_book_tickets(client):
    # This endpoint does not exist yet
    response = client.post(
        "/api/events/1/book",
        json={"quantity": 2}
    )

    assert response.status_code in [200, 201]


def test_booking_rejects_zero_quantity(client):
    response = client.post(
        "/api/events/1/book",
        json={"quantity": 0}
    )

    assert response.status_code == 422


def test_booking_rejects_excess_seats(client):
    response = client.post(
        "/api/events/1/book",
        json={"quantity": 200}
    )

    assert response.status_code == 400


def test_booking_requires_authentication(client):
    response = client.post(
        "/api/events/1/book",
        json={"quantity": 1}
    )

    assert response.status_code == 401
