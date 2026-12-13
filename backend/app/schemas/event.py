
from datetime import datetime, timezone

from pydantic import BaseModel, Field, ConfigDict, field_validator


class EventCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    event_code: str = Field(min_length=2, max_length=50)
    description: str | None = None

    # Optional event poster URL.
    image_url: str | None = Field(default=None, max_length=1000)

    venue: str = Field(min_length=2, max_length=200)
    event_date: datetime
    ticket_price: float = Field(gt=0)
    total_seats: int = Field(gt=0)

    @field_validator("event_date")
    @classmethod
    def validate_event_date(cls, value):
        # Preserve the existing event-date validation.
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)

        if value <= datetime.now(timezone.utc):
            raise ValueError("Event date must be in the future")

        return value


class EventResponse(BaseModel):
    id: int
    name: str
    event_code: str
    description: str | None
    image_url: str | None
    venue: str
    event_date: datetime
    ticket_price: float
    total_seats: int
    available_seats: int

    model_config = ConfigDict(from_attributes=True)


class SeatAddition(BaseModel):
    seats: int = Field(gt=0)
