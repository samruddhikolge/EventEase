# EventEase --- Full-Stack Event Ticket Booking Platform

EventEase is a full-stack web application that allows users to discover
events, register and sign in, book tickets, and manage their
reservations. It also provides an administrator dashboard for managing
events, ticket categories, pricing, seat availability, and bookings.

The application uses a **React frontend** and a **FastAPI backend**,
with **SQLite** for data persistence.

## Features

-   **User Authentication:** User registration and login with JWT-based
    authentication.
-   **Role-Based Access:** Separate user and administrator permissions.
    -   **Admin:** Create, update, and delete events; manage ticket
        categories, prices, and seat inventory.
    -   **User:** Browse events, book tickets, view personal bookings,
        and cancel eligible bookings.
-   **Event Management:** Create and manage events with descriptions,
    dates, categories, images, and ticket inventory.
-   **Event Discovery:** Browse upcoming events and filter events by
    category.
-   **VIP and General Tickets:** Configure separate prices and seat
    quantities for VIP and General ticket categories.
-   **Booking Management:** Validate ticket quantity and availability
    before confirming a booking.
-   **Inventory Management:** Update the relevant ticket-category seat
    count after booking and restore inventory after an eligible
    cancellation.
-   **Booking History:** Users can view their bookings and ticket
    categories.
-   **Admin Dashboard:** Review events, bookings, ticket sales, and
    revenue information.
-   **API Documentation:** Interactive API documentation provided by
    FastAPI.

## Technology Stack

-   **Frontend:** React, Vite, Tailwind CSS (where configured)
-   **Backend:** Python, FastAPI
-   **Database:** SQLite
-   **ORM:** SQLAlchemy
-   **Authentication:** JWT
-   **Testing:** Pytest
-   **Version Control:** Git and GitHub

## Project Structure

``` text
event-ticket-booking/
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── main.py
│   │   ├── database.py
│   │   └── config.py
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   └── pages/
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── README.md
└── AI_USAGE.md
```

## Setup Instructions

### Prerequisites

Make sure the following are installed:

-   Python (compatible with the packages in `backend/requirements.txt`)
-   Node.js and npm
-   Git

Check your installations:

``` powershell
python --version
node --version
npm --version
git --version
```

### 1. Clone the Repository

``` powershell
git clone https://github.com/samruddhikolge/EventEase.git
cd EventEase
```

### 2. Configure and Run the Backend

Open a terminal and navigate to the backend folder:

``` powershell
cd backend
```

Create a virtual environment:

``` powershell
python -m venv venv
```

Activate it on Windows PowerShell:

``` powershell
.\venv\Scripts\Activate.ps1
```

Install the Python dependencies:

``` powershell
pip install -r requirements.txt
```

Review `app/config.py` and provide any required local configuration
values before starting the server. Keep credentials and secret keys out
of Git.

Start the FastAPI development server:

``` powershell
uvicorn app.main:app --reload
```

The backend will be available at:

``` text
http://127.0.0.1:8000
```

### 3. Configure and Run the Frontend

Open a **second terminal** and navigate to the frontend folder from the
repository root:

``` powershell
cd frontend
```

Install the frontend dependencies:

``` powershell
npm install
```

Start the Vite development server:

``` powershell
npm run dev
```

Vite displays the frontend URL in the terminal. The default development
URL is:

``` text
http://localhost:5173
```

Keep both the backend and frontend terminals running while using the
application.

## API Documentation

When the backend is running, open:

-   **Swagger UI:** http://127.0.0.1:8000/docs
-   **ReDoc:** http://127.0.0.1:8000/redoc

These pages show the available API endpoints and allow you to try
requests.

## Running Tests

The backend tests use Pytest.

From the project root:

``` powershell
cd backend
```

Activate the virtual environment if it is not already active:

``` powershell
.\venv\Scripts\Activate.ps1
```

Run the test suite:

``` powershell
pytest -v
```

Run a particular test module:

``` powershell
pytest -v tests/test_bookings.py
```

Use the actual test output when reporting results. Do not describe tests
as passing unless they have been run successfully.

## Database Migration Notes

The backend includes scripts for updating event and ticket-category
data:

-   `migrate_event_categories.py`
-   `migrate_ticket_categories.py`

Before running a migration on an existing database, stop the application
and make a backup of the database. Review the script to confirm which
database it targets, then run it from the backend environment.

Local SQLite database files should not be committed to the repository.

## Development Methodology --- Red, Green, Refactor

EventEase includes test-first development work reflected in its Git
history.

-   **Red:** Write a test for the expected behaviour and confirm that it
    fails for the intended reason.
-   **Green:** Implement the functionality required to make the test
    pass.
-   **Refactor:** Improve the code while keeping the relevant tests
    passing.

The existing commit history includes test-focused commits for ticket
booking, event seat management, booking cancellation, and My Bookings
API scenarios, followed by related implementation commits.

The commit history is evidence of test-first development. A complete
Red--Green--Refactor cycle should only be claimed for a feature when its
failing test, passing implementation, and refactoring evidence can be
demonstrated.

## Security

-   Do not commit `.env` files, passwords, API tokens, secret keys, or
    local database files.
-   Keep local configuration separate from source code.
-   Validate permissions and business rules on the backend, not only in
    the frontend.
-   Review administrative scripts before running them.

## AI Assistance

AI tools, including ChatGPT, were used as development-support tools for
learning, debugging, exploring implementation approaches, discussing
test scenarios, and preparing documentation.

EventEase is an **individual project** authored by **Samruddhi Kolge**.
The author is responsible for reviewing, integrating, running, testing,
and verifying the final implementation. AI tools are acknowledged as
assistants and are not represented as Git co-authors.

For details, see [AI_USAGE.md](AI_USAGE.md).

## Author

**Samruddhi Kolge**

GitHub: [samruddhikolge](https://github.com/samruddhikolge)
