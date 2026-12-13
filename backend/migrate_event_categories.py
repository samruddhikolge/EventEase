"""
Add the event category column to an existing EventEase SQLite database.

Run from the backend directory:
    python migrate_event_categories.py
"""
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "event_booking.db"

def main():
    if not DB_PATH.exists():
        raise FileNotFoundError(
            f"Database not found at {DB_PATH}. Run this script from your existing backend project."
        )

    connection = sqlite3.connect(DB_PATH)
    try:
        cursor = connection.cursor()
        tables = {
            row[0]
            for row in cursor.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            ).fetchall()
        }
        if "events" not in tables:
            raise RuntimeError("The events table was not found in event_booking.db.")

        columns = {
            row[1] for row in cursor.execute("PRAGMA table_info(events)").fetchall()
        }
        if "category" not in columns:
            cursor.execute(
                "ALTER TABLE events ADD COLUMN category VARCHAR(50) NOT NULL DEFAULT 'Other'"
            )
            print("Added events.category column.")
        else:
            print("events.category already exists; no schema change needed.")

        cursor.execute(
            "UPDATE events SET category = 'Other' WHERE category IS NULL OR TRIM(category) = ''"
        )
        connection.commit()
        print("Migration completed. Existing events are assigned to category 'Other'.")
    finally:
        connection.close()

if __name__ == "__main__":
    main()