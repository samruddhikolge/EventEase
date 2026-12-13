from datetime import datetime, timezone

from pydantic import BaseModel, Field, ConfigDict, field_validator, model_validator


class EventCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    event_code: str = Field(min_length=2, max_length=50)
    description: str | None = None
    image_url: str | None = Field(default=None, max_length=1000)
    venue: str = Field(min_length=2, max_length=200)
    event_date: datetime
    category: str = Field(default="Other", min_length=2, max_length=50)

    # Legacy fields are retained for compatibility with existing event forms.
    ticket_price: float = Field(gt=0)
    total_seats: int = Field(gt=0)

    # New category fields. If omitted, all existing seats become General seats.
    vip_price: float = Field(default=0, ge=0)
    vip_total_seats: int = Field(default=0, ge=0)
    general_price: float | None = Field(default=None, gt=0)
    general_total_seats: int | None = Field(default=None, ge=0)

    @field_validator("event_date")
    @classmethod
    def validate_event_date(cls, value):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        if value <= datetime.now(timezone.utc):
            raise ValueError("Event date must be in the future")
        return value

    @model_validator(mode="after")
    def validate_ticket_categories(self):
        if self.general_total_seats is None:
            self.general_total_seats = self.total_seats - self.vip_total_seats

        if self.general_price is None:
            self.general_price = self.ticket_price

        if self.vip_total_seats + self.general_total_seats <= 0:
            raise ValueError("At least one ticket must be configured")

        if self.vip_total_seats > 0 and self.vip_price <= 0:
            raise ValueError("VIP ticket price must be greater than zero")

        if self.general_total_seats > 0 and self.general_price <= 0:
            raise ValueError("General ticket price must be greater than zero")

        if self.vip_total_seats + self.general_total_seats != self.total_seats:
            self.total_seats = self.vip_total_seats + self.general_total_seats

        prices = []
        if self.vip_total_seats > 0:
            prices.append(self.vip_price)
        if self.general_total_seats > 0:
            prices.append(self.general_price)

        # Keep the legacy ticket_price field equal to the lowest available category.
        self.ticket_price = min(prices)
        return self


class EventResponse(BaseModel):
    id: int
    name: str
    event_code: str
    description: str | None
    image_url: str | None
    venue: str
    event_date: datetime
    category: str

    # Aggregate compatibility fields.
    ticket_price: float
    total_seats: int
    available_seats: int

    # VIP category.
    vip_price: float
    vip_total_seats: int
    vip_available_seats: int

    # General category.
    general_price: float
    general_total_seats: int
    general_available_seats: int

    model_config = ConfigDict(from_attributes=True)


class SeatAddition(BaseModel):
    seats: int = Field(gt=0)