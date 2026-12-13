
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

#add cancellation 

from app.models.booking import Booking


def create_existing_booking(db_session, event_date=None):
    """Create a user, event, and already-confirmed booking for cancellation tests."""
    user = User(
        name="Cancellation User",
        email="cancel_user@example.com",
        hashed_password="test_hash",
        role="user"
    )

    event = Event(
        name="Cancellation Concert",
        event_code="CANCEL100",
        description="Cancellation test",
        venue="Pune",
        event_date=event_date or (
            datetime.now(timezone.utc) + timedelta(days=30)
        ),
        ticket_price=500,
        total_seats=100,
        available_seats=98
    )

    db_session.add_all([user, event])
    db_session.commit()
    db_session.refresh(user)
    db_session.refresh(event)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        quantity=2,
        total_price=1000,
        status="confirmed"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    return user, event, booking


def test_user_can_cancel_own_booking(client, db_session):
    user, event, booking = create_existing_booking(db_session)
    authenticate_test_user(user)

    try:
        response = client.post(
            f"/api/bookings/{booking.id}/cancel"
        )

        assert response.status_code == 200
        assert response.json()["status"] == "cancelled"

        db_session.refresh(event)
        assert event.available_seats == 100
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_user_cannot_cancel_another_users_booking(client, db_session):
    owner, event, booking = create_existing_booking(db_session)

    another_user = User(
        name="Another User",
        email="another_cancel@example.com",
        hashed_password="test_hash",
        role="user"
    )
    db_session.add(another_user)
    db_session.commit()
    db_session.refresh(another_user)

    authenticate_test_user(another_user)

    try:
        response = client.post(
            f"/api/bookings/{booking.id}/cancel"
        )

        assert response.status_code == 403

        db_session.refresh(event)
        assert event.available_seats == 98
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_booking_cannot_be_cancelled_twice(client, db_session):
    user, event, booking = create_existing_booking(db_session)
    authenticate_test_user(user)

    try:
        first_response = client.post(
            f"/api/bookings/{booking.id}/cancel"
        )
        assert first_response.status_code == 200

        second_response = client.post(
            f"/api/bookings/{booking.id}/cancel"
        )
        assert second_response.status_code == 400

        db_session.refresh(event)
        assert event.available_seats == 100
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_booking_cannot_be_cancelled_after_event_starts(client, db_session):
    past_date = datetime.now(timezone.utc) - timedelta(days=1)

    user, event, booking = create_existing_booking(
        db_session,
        event_date=past_date
    )
    authenticate_test_user(user)

    try:
        response = client.post(
            f"/api/bookings/{booking.id}/cancel"
        )

        assert response.status_code == 400

        db_session.refresh(event)
        assert event.available_seats == 98
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_cancel_nonexistent_booking(client, db_session):
    user = User(
        name="Missing Booking User",
        email="missing_booking@example.com",
        hashed_password="test_hash",
        role="user"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    authenticate_test_user(user)

    try:
        response = client.post("/api/bookings/9999/cancel")
        assert response.status_code == 404
    finally:
        app.dependency_overrides.pop(get_current_user, None)

#BOOKING APIS

def test_user_can_view_own_bookings(client, db_session):
    user, event, booking = create_existing_booking(db_session)
    authenticate_test_user(user)

    try:
        response = client.get("/api/bookings/me")

        assert response.status_code == 200
        data = response.json()

        assert len(data) == 1
        assert data[0]["id"] == booking.id
        assert data[0]["event_id"] == event.id
        assert data[0]["quantity"] == 2
        assert data[0]["total_price"] == 1000
        assert data[0]["status"] == "confirmed"
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_user_cannot_view_another_users_bookings(client, db_session):
    owner, event, booking = create_existing_booking(db_session)

    another_user = User(
        name="Another User",
        email="another_view@example.com",
        hashed_password="test_hash",
        role="user"
    )
    db_session.add(another_user)
    db_session.commit()
    db_session.refresh(another_user)

    authenticate_test_user(another_user)

    try:
        response = client.get("/api/bookings/me")

        assert response.status_code == 200
        assert response.json() == []
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_user_with_no_bookings_gets_empty_list(client, db_session):
    user = User(
        name="New User",
        email="new_user_booking@example.com",
        hashed_password="test_hash",
        role="user"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    authenticate_test_user(user)

    try:
        response = client.get("/api/bookings/me")

        assert response.status_code == 200
        assert response.json() == []
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_view_bookings_requires_authentication(client):
    response = client.get("/api/bookings/me")

    assert response.status_code == 401
