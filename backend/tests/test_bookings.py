
from datetime import datetime, timedelta, timezone

from app.main import app
from app.database import get_db
from app.auth_dependencies import get_current_user
from app.models.user import User
from app.models.event import Event


def create_booking_data(db_session):
    """Create a test user and event."""

    user = User(
        name="Rahul",
        email="rahul_booking@example.com",
        hashed_password="test_hash",
        role="user"
    )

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

    db_session.add_all([user, event])
    db_session.commit()
    db_session.refresh(user)
    db_session.refresh(event)

    return user, event


def authenticate_test_user(user):
    app.dependency_overrides[get_current_user] = lambda: user


def test_user_can_book_tickets(client, db_session):
    user, event = create_booking_data(db_session)
    authenticate_test_user(user)

    try:
        response = client.post(
            f"/api/events/{event.id}/book",
            json={"quantity": 2}
        )

        assert response.status_code == 201
        assert response.json()["quantity"] == 2
        assert response.json()["total_price"] == 1000

        db_session.refresh(event)
        assert event.available_seats == 98

    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_booking_rejects_zero_quantity(client, db_session):
    user, event = create_booking_data(db_session)
    authenticate_test_user(user)

    try:
        response = client.post(
            f"/api/events/{event.id}/book",
            json={"quantity": 0}
        )

        assert response.status_code == 422

    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_booking_rejects_excess_seats(client, db_session):
    user, event = create_booking_data(db_session)
    authenticate_test_user(user)

    try:
        response = client.post(
            f"/api/events/{event.id}/book",
            json={"quantity": 200}
        )

        assert response.status_code == 400

        db_session.refresh(event)
        assert event.available_seats == 100

    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_booking_requires_authentication(client, db_session):
    _, event = create_booking_data(db_session)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"quantity": 1}
    )

    assert response.status_code == 401
