
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.event import Event
from app.schemas.event import EventCreate, EventResponse
from app.auth_dependencies import require_admin
from datetime import datetime, timezone
from sqlalchemy import or_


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
