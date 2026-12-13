from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.schemas.booking import BookingCreate, BookingResponse
from app.auth_dependencies import get_current_user

router = APIRouter(prefix="/api/events", tags=["Ticket Booking"])
cancellation_router = APIRouter(prefix="/api/bookings", tags=["Booking Management"])


def utc_aware(value):
    """Treat legacy SQLite naive datetimes as UTC for comparisons."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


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
    event = (
        db.query(Event)
        .filter(Event.id == event_id)
        .with_for_update()
        .first()
    )

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if utc_aware(event.event_date) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Cannot book tickets for past events"
        )

    # Support events created before VIP/General columns were migrated.
    if (event.vip_total_seats or 0) == 0 and (event.general_total_seats or 0) == 0:
        event.general_price = event.ticket_price
        event.general_total_seats = event.total_seats
        event.general_available_seats = event.available_seats

    category = booking_data.ticket_category
    quantity = booking_data.quantity

    if category == "VIP":
        available = event.vip_available_seats or 0
        price = event.vip_price or 0
    else:
        available = event.general_available_seats or 0
        price = event.general_price or event.ticket_price

    if available <= 0 or price <= 0:
        raise HTTPException(
            status_code=400,
            detail=f"{category} tickets are not available"
        )

    if quantity > available:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough {category} tickets available"
        )

    new_booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        quantity=quantity,
        total_price=price * quantity,
        ticket_category=category,
        status="confirmed"
    )

    if category == "VIP":
        event.vip_available_seats -= quantity
    else:
        event.general_available_seats -= quantity

    event.available_seats = (
        event.vip_available_seats + event.general_available_seats
    )

    try:
        db.add(new_booking)
        db.commit()
        db.refresh(new_booking)
        return new_booking
    except Exception:
        db.rollback()
        raise


@cancellation_router.post("/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()

    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You cannot cancel another user's booking"
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=400,
            detail="Booking has already been cancelled"
        )

    event = (
        db.query(Event)
        .filter(Event.id == booking.event_id)
        .with_for_update()
        .first()
    )
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if utc_aware(event.event_date) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Cannot cancel booking after event has started"
        )

    try:
        category = getattr(booking, "ticket_category", "General") or "General"

        # Older events without category inventory are treated as General.
        if (event.vip_total_seats or 0) == 0 and (event.general_total_seats or 0) == 0:
            event.general_total_seats = event.total_seats
            event.general_available_seats = event.available_seats
            event.general_price = event.ticket_price

        booking.status = "cancelled"

        if category == "VIP":
            event.vip_available_seats += booking.quantity
        else:
            event.general_available_seats += booking.quantity

        event.available_seats = (
            event.vip_available_seats + event.general_available_seats
        )

        db.commit()
        db.refresh(booking)

        return {
            "message": "Booking cancelled successfully",
            "booking_id": booking.id,
            "status": booking.status,
            "refunded_seats": booking.quantity,
            "ticket_category": category
        }
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Booking cancellation failed"
        )


@cancellation_router.get("/me", response_model=list[BookingResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.booking_date.desc())
        .all()
    )
