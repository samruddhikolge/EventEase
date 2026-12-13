from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.schemas.event import EventCreate, EventResponse, SeatAddition
from app.auth_dependencies import require_admin


router = APIRouter(prefix="/api/events", tags=["Events"])


def set_event_values(event: Event, data: EventCreate, creating: bool = False):
    """
    Copy event details and ticket configuration onto an Event model.

    On update, already-booked seats are preserved. The admin cannot reduce
    either ticket category below the number of tickets already sold.
    """
    event.name = data.name
    event.event_code = data.event_code
    event.description = data.description
    event.image_url = data.image_url
    event.venue = data.venue
    event.event_date = data.event_date
    event.category = data.category

    old_vip_total = event.vip_total_seats or 0
    old_vip_available = event.vip_available_seats or 0
    old_general_total = event.general_total_seats or 0
    old_general_available = event.general_available_seats or 0

    # Move legacy inventory into General when editing an event created
    # before VIP/General ticket categories were introduced.
    if not creating and old_vip_total == 0 and old_general_total == 0:
        old_general_total = event.total_seats or 0
        old_general_available = event.available_seats or 0

    vip_booked = 0 if creating else old_vip_total - old_vip_available
    general_booked = 0 if creating else old_general_total - old_general_available

    if data.vip_total_seats < vip_booked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "VIP seats cannot be reduced below the number "
                "already booked"
            ),
        )

    if data.general_total_seats < general_booked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "General seats cannot be reduced below the number "
                "already booked"
            ),
        )

    event.vip_price = data.vip_price
    event.vip_total_seats = data.vip_total_seats
    event.vip_available_seats = data.vip_total_seats - vip_booked

    event.general_price = data.general_price
    event.general_total_seats = data.general_total_seats
    event.general_available_seats = data.general_total_seats - general_booked

    # Keep the legacy aggregate fields synchronized.
    event.total_seats = event.vip_total_seats + event.general_total_seats
    event.available_seats = (
        event.vip_available_seats + event.general_available_seats
    )

    # The old ticket_price field represents the cheapest configured category.
    active_prices = []
    if event.vip_total_seats > 0:
        active_prices.append(event.vip_price)
    if event.general_total_seats > 0:
        active_prices.append(event.general_price)

    if not active_prices:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one ticket category must have seats",
        )

    event.ticket_price = min(active_prices)


@router.get("", response_model=list[EventResponse])
def get_events(
    category: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    """
    Return events for the Home page and Admin Dashboard.

    Optional query parameters:
      - category=Music
      - search=concert
    """
    query = db.query(Event)

    if category and category.strip().lower() not in ("all", "all events"):
        query = query.filter(
            func.lower(Event.category) == category.strip().lower()
        )

    if search and search.strip():
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Event.name.ilike(search_term),
                Event.description.ilike(search_term),
                Event.venue.ilike(search_term),
                Event.event_code.ilike(search_term),
            )
        )

    return query.order_by(Event.event_date.asc()).all()


@router.get("/search", response_model=list[EventResponse])
def search_events(
    q: str,
    db: Session = Depends(get_db),
):
    """Compatibility search endpoint for existing frontend code."""
    current_time = datetime.now(timezone.utc)

    return (
        db.query(Event)
        .filter(
            Event.event_date > current_time,
            Event.available_seats > 0,
            or_(
                Event.name.ilike(f"%{q}%"),
                Event.venue.ilike(f"%{q}%"),
                Event.event_code.ilike(f"%{q}%"),
            ),
        )
        .order_by(Event.event_date.asc())
        .all()
    )


@router.get("/admin/summary")
def get_admin_summary(
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """Return booking and ticket summary for the admin dashboard."""
    confirmed = db.query(Booking).filter(Booking.status == "confirmed")

    total_revenue = confirmed.with_entities(
        func.coalesce(func.sum(Booking.total_price), 0)
    ).scalar()

    total_bookings = confirmed.with_entities(
        func.count(Booking.id)
    ).scalar()

    tickets_sold = confirmed.with_entities(
        func.coalesce(func.sum(Booking.quantity), 0)
    ).scalar()

    vip_sold = confirmed.filter(
        Booking.ticket_category == "VIP"
    ).with_entities(
        func.coalesce(func.sum(Booking.quantity), 0)
    ).scalar()

    general_sold = confirmed.filter(
        Booking.ticket_category == "General"
    ).with_entities(
        func.coalesce(func.sum(Booking.quantity), 0)
    ).scalar()

    return {
        "total_revenue": float(total_revenue or 0),
        "total_bookings": int(total_bookings or 0),
        "tickets_sold": int(tickets_sold or 0),
        "vip_tickets_sold": int(vip_sold or 0),
        "general_tickets_sold": int(general_sold or 0),
        "total_events": db.query(func.count(Event.id)).scalar() or 0,
        "available_seats": db.query(
            func.coalesce(func.sum(Event.available_seats), 0)
        ).scalar() or 0,
    }


@router.get("/{event_id}", response_model=EventResponse)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
):
    """Return one event by its ID."""
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    return event


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """Create an event with its category and VIP/General ticket inventory."""
    existing_event = (
        db.query(Event)
        .filter(Event.event_code == event_data.event_code)
        .first()
    )

    if existing_event:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists",
        )

    # Initialize all required model fields before applying validated values.
    new_event = Event(
        name=event_data.name,
        event_code=event_data.event_code,
        description=event_data.description,
        image_url=event_data.image_url,
        venue=event_data.venue,
        event_date=event_data.event_date,
        category=event_data.category,
        ticket_price=event_data.ticket_price,
        total_seats=event_data.total_seats,
        available_seats=event_data.total_seats,
        vip_price=0,
        vip_total_seats=0,
        vip_available_seats=0,
        general_price=event_data.ticket_price,
        general_total_seats=event_data.total_seats,
        general_available_seats=event_data.total_seats,
    )

    set_event_values(new_event, event_data, creating=True)

    try:
        db.add(new_event)
        db.commit()
        db.refresh(new_event)
        return new_event
    except Exception:
        db.rollback()
        raise


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    event_data: EventCreate,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """Update event details, category, prices, and seat inventory."""
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    duplicate_code = (
        db.query(Event)
        .filter(
            Event.event_code == event_data.event_code,
            Event.id != event_id,
        )
        .first()
    )

    if duplicate_code:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists",
        )

    set_event_values(event, event_data)

    try:
        db.commit()
        db.refresh(event)
        return event
    except Exception:
        db.rollback()
        raise


@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """Delete an event. Reject deletion when bookings still reference it."""
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    linked_bookings = (
        db.query(Booking)
        .filter(Booking.event_id == event_id)
        .first()
    )

    if linked_bookings:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "This event has booking records and cannot be deleted. "
                "Keep it in the system so booking history remains available."
            ),
        )

    try:
        db.delete(event)
        db.commit()
        return {"message": "Event deleted successfully"}
    except Exception:
        db.rollback()
        raise


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_event_seats(
    event_id: int,
    seat_data: SeatAddition,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """
    Add seats to the General category.

    This keeps the existing Add Seats API behavior while updating both
    category-specific and aggregate inventory.
    """
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    # Convert any legacy inventory into General before adding more seats.
    if (event.vip_total_seats or 0) == 0 and (
        event.general_total_seats or 0
    ) == 0:
        event.general_total_seats = event.total_seats or 0
        event.general_available_seats = event.available_seats or 0
        event.general_price = event.ticket_price

    event.general_total_seats += seat_data.seats
    event.general_available_seats += seat_data.seats
    event.total_seats += seat_data.seats
    event.available_seats += seat_data.seats

    try:
        db.commit()
        db.refresh(event)
        return event
    except Exception:
        db.rollback()
        raise
