from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


class BookingCreate(BaseModel):
    quantity: int = Field(gt=0)
    ticket_category: Literal["VIP", "General"] = "General"


class BookingResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    quantity: int
    total_price: float
    ticket_category: str
    status: str

    model_config = ConfigDict(from_attributes=True)
