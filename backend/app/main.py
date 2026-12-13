
# Import FastAPI
from fastapi import FastAPI

# Import database components
from app.database import Base, engine

# Import user model so SQLAlchemy knows about the table
from app.models.user import User

# Import authentication router
from app.routers.auth import router as auth_router
 #Import authenatication for event from routers
from app.routers.events import router as events_router
from app.models.booking import Booking
from app.routers.bookings import router as bookings_router

from app.routers.bookings import router as bookings_router
from app.routers.bookings import cancellation_router
from fastapi.middleware.cors import CORSMiddleware

# Create database tables if they do not exist
Base.metadata.create_all(bind=engine)

# Create FastAPI application
app = FastAPI(
    title="Event Ticket Booking System",
    description="API for event management and ticket booking",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Register authentication endpoints
app.include_router(auth_router)
app.include_router(events_router)

# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Event Ticket Booking System",
        "status": "Running"
    }


# Health-check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy"}

app.include_router(bookings_router)

app.include_router(bookings_router)
app.include_router(cancellation_router)