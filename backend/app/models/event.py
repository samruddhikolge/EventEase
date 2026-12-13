
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from app.database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(150), nullable=False)

    event_code = Column(
        String(50),
        unique=True,
        index=True,
        nullable=False
    )

    description = Column(Text, nullable=True)

    # Optional image URL for the event poster.
    image_url = Column(String(1000), nullable=True)

    venue = Column(String(200), nullable=False)

    event_date = Column(DateTime(timezone=True), nullable=False)

    ticket_price = Column(Float, nullable=False)

    total_seats = Column(Integer, nullable=False)
    available_seats = Column(Integer, nullable=False)
