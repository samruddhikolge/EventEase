"""Safely add VIP/General ticket fields to an existing SQLite database.

Run this once from the backend directory:
    python migrate_ticket_categories.py

The script preserves existing events and bookings. Existing inventory is
migrated into the General category; VIP inventory starts at zero.
"""
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "event_booking.db"

EVENT_COLUMNS = {
    "vip_price": "FLOAT NOT NULL DEFAULT 0",
    "vip_total_seats": "INTEGER NOT NULL DEFAULT 0",
    "vip_available_seats": "INTEGER NOT NULL DEFAULT 0",
    "general_price": "FLOAT NOT NULL DEFAULT 0",
    "general_total_seats": "INTEGER NOT NULL DEFAULT 0",
    "general_available_seats": "INTEGER NOT NULL DEFAULT 0",
}

BOOKING_COLUMNS = {
    "ticket_category": "VARCHAR(20) NOT NULL DEFAULT 'General'",
}


def get_columns(connection, table_name):
    rows = connection.execute(f"PRAGMA table_info({table_name})").fetchall()
    return {row[1] for row in rows}


def add_missing_columns(connection, table_name, columns):
    existing = get_columns(connection, table_name)
    for column_name, column_definition in columns.items():
        if column_name not in existing:
            connection.execute(
                f"ALTER TABLE {table_name} "
                f"ADD COLUMN {column_name} {column_definition}"
            )
            print(f"Added {table_name}.{column_name}")


def main():
    if not DB_PATH.exists():
        raise FileNotFoundError(
            f"Database not found at {DB_PATH}. Run the backend once first "
            "so SQLAlchemy creates the existing tables."
        )

    connection = sqlite3.connect(DB_PATH)
    try:
        tables = {
            row[0]
            for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            ).fetchall()
        }

        if "events" not in tables or "bookings" not in tables:
            raise RuntimeError(
                "Expected events and bookings tables. Check the database path."
            )

        add_missing_columns(connection, "events", EVENT_COLUMNS)
        add_missing_columns(connection, "bookings", BOOKING_COLUMNS)

        # Preserve every event's current seat count and price as General tickets.
        connection.execute("""
            UPDATE events
            SET general_price = ticket_price,
                general_total_seats = total_seats,
                general_available_seats = available_seats
            WHERE general_total_seats = 0
              AND vip_total_seats = 0
        """)

        # All bookings created before category support were General bookings.
        connection.execute("""
            UPDATE bookings
            SET ticket_category = 'General'
            WHERE ticket_category IS NULL OR ticket_category = ''
        """)

        connection.commit()
        print("VIP/General ticket database migration completed.")
        print("Existing events and bookings were preserved.")
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


if __name__ == "__main__":
    main()