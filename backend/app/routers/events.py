
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.event import Event
from app.schemas.event import EventCreate, EventResponse
from app.auth_dependencies import require_admin
from datetime import datetime, timezone
from sqlalchemy import or_
from app.schemas.event import SeatAddition


router = APIRouter(
    prefix="/api/events",
    tags=["Events"]
)


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED
)
def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    # Check whether event code already exists
    existing_event = db.query(Event).filter(
        Event.event_code == event_data.event_code
    ).first()

    if existing_event:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists"
        )

    # Create new event
    new_event = Event(
        name=event_data.name,
        event_code=event_data.event_code,
        description=event_data.description,
        image_url=event_data.image_url,
        venue=event_data.venue,
        event_date=event_data.event_date,
        ticket_price=event_data.ticket_price,
        total_seats=event_data.total_seats,
        available_seats=event_data.total_seats
    )

    try:
        db.add(new_event)
        db.commit()
        db.refresh(new_event)
        return new_event

    except Exception:
        db.rollback()
        raise


# View all upcoming events
@router.get("", response_model=list[EventResponse])
def get_all_events(db: Session = Depends(get_db)):

    current_time = datetime.now(timezone.utc)

    events = db.query(Event).filter(
        Event.event_date > current_time,
        Event.available_seats > 0
    ).order_by(Event.event_date.asc()).all()

    return events


# Search upcoming events
@router.get("/search", response_model=list[EventResponse])
def search_events(
    q: str,
    db: Session = Depends(get_db)
):
    current_time = datetime.now(timezone.utc)

    events = db.query(Event).filter(
        Event.event_date > current_time,
        Event.available_seats > 0,
        or_(
            Event.name.ilike(f"%{q}%"),
            Event.venue.ilike(f"%{q}%"),
            Event.event_code.ilike(f"%{q}%")
        )
    ).order_by(Event.event_date.asc()).all()

    return events

#UPDATING 

@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    event_data: EventCreate,
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    # Find the event
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Check whether another event uses this event code
    duplicate_code = db.query(Event).filter(
        Event.event_code == event_data.event_code,
        Event.id != event_id
    ).first()

    if duplicate_code:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists"
        )

    # Calculate how many seats have already been booked
    booked_seats = event.total_seats - event.available_seats

    # Do not reduce total seats below already-booked seats
    if event_data.total_seats < booked_seats:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Total seats cannot be less than booked seats"
        )

    # Update event information
    event.name = event_data.name
    event.event_code = event_data.event_code
    event.description = event_data.description
    event.image_url = event_data.image_url
    event.venue = event_data.venue
    event.event_date = event_data.event_date
    event.ticket_price = event_data.ticket_price
    event.total_seats = event_data.total_seats

    # Preserve existing bookings
    event.available_seats = event_data.total_seats - booked_seats

    try:
        db.commit()
        db.refresh(event)
        return event

    except Exception:
        db.rollback()
        raise
#DELETING ONLY ADMINS 

@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    # Find event
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Delete event
    db.delete(event)
    db.commit()

    return {
        "message": "Event deleted successfully"
    }

#ADDING SAETS

@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_event_seats(
    event_id: int,
    seat_data: SeatAddition,
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    # Find the event
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Increase total and available seats
    event.total_seats += seat_data.seats
    event.available_seats += seat_data.seats

    try:
        db.commit()
        db.refresh(event)
        return event

    except Exception:
        db.rollback()
        raise


