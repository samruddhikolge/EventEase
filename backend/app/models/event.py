from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from app.database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    event_code = Column(String(50), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    image_url = Column(String(1000), nullable=True)
    venue = Column(String(200), nullable=False)
    event_date = Column(DateTime(timezone=True), nullable=False)
    # Broad event type used by the Home page category filter.
    category = Column(String(50), nullable=False, default="Other")
   # category = Column(String(50), nullable=False, default="Other")

    # Legacy aggregate fields retained for existing homepage/API code.
    ticket_price = Column(Float, nullable=False)
    total_seats = Column(Integer, nullable=False)
    available_seats = Column(Integer, nullable=False)

    # Category-specific inventory and pricing.
    vip_price = Column(Float, nullable=False, default=0.0)
    vip_total_seats = Column(Integer, nullable=False, default=0)
    vip_available_seats = Column(Integer, nullable=False, default=0)

    general_price = Column(Float, nullable=False, default=0.0)
    general_total_seats = Column(Integer, nullable=False, default=0)
    general_available_seats = Column(Integer, nullable=False, default=0)