
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.schemas.booking import BookingCreate, BookingResponse
from app.auth_dependencies import get_current_user
cancellation_router = APIRouter(
    prefix="/api/bookings",
    tags=["Booking Cancellation"]
)

router = APIRouter(
    prefix="/api/events",
    tags=["Ticket Booking"]
)


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED
)
def book_tickets(
    event_id: int,
    booking_data: BookingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Find event
    event = db.query(Event).filter(
        Event.id == event_id
    ).with_for_update().first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    # Reject past events
    from datetime import datetime, timezone

    event_date = event.event_date
    if event_date.tzinfo is None:
        event_date = event_date.replace(tzinfo=timezone.utc)

    if event_date <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Cannot book tickets for past events"
        )

    # Check seat availability
    if booking_data.quantity > event.available_seats:
        raise HTTPException(
            status_code=400,
            detail="Not enough seats available"
        )

    # Calculate price on backend
    total_price = event.ticket_price * booking_data.quantity

    # Create booking
    new_booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        quantity=booking_data.quantity,
        total_price=total_price,
        status="confirmed"
    )

    # Reduce available seats
    event.available_seats -= booking_data.quantity

    try:
        db.add(new_booking)
        db.commit()
        db.refresh(new_booking)
        return new_booking

    except Exception:
        db.rollback()
        raise


# Cancellation endpoint

from datetime import datetime, timezone


@cancellation_router.post("/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id
    ).first()

    if booking is None:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    # Only the booking owner can cancel.
    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You cannot cancel another user's booking"
        )

    # Prevent duplicate cancellation.
    if booking.status == "cancelled":
        raise HTTPException(
            status_code=400,
            detail="Booking has already been cancelled"
        )

    event = db.query(Event).filter(
        Event.id == booking.event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    # Normalize event date before comparing.
    event_date = event.event_date
    if event_date.tzinfo is None:
        event_date = event_date.replace(tzinfo=timezone.utc)

    if event_date <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Cannot cancel booking after event has started"
        )

    try:
        booking.status = "cancelled"
        event.available_seats += booking.quantity

        db.commit()
        db.refresh(booking)

        return {
            "message": "Booking cancelled successfully",
            "booking_id": booking.id,
            "status": booking.status,
            "refunded_seats": booking.quantity
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Booking cancellation failed"
        )
