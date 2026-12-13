
from pydantic import BaseModel, Field, ConfigDict


class BookingCreate(BaseModel):
    quantity: int = Field(gt=0)


class BookingResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    quantity: int
    total_price: float
    status: str

    model_config = ConfigDict(from_attributes=True)
