
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Ticket,
  Users,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  RefreshCw,
  X,
  Save,
  Armchair,
} from "lucide-react";

const API = "http://127.0.0.1:8000";

// Empty event form used when adding a new event.
const EMPTY_EVENT = {
  name: "",
  event_code: "",
  description: "",
  image_url: "",
  venue: "",
  event_date: "",
  ticket_price: "",
  total_seats: "",
};

function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState(EMPTY_EVENT);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Store the number of additional seats entered for each event.
  const [seatInputs, setSeatInputs] = useState({});

  const token = localStorage.getItem("access_token");

  // Common headers for protected API requests.
  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  // Load and verify the logged-in user, then fetch events.
  const loadDashboard = useCallback(async () => {
    const currentToken = localStorage.getItem("access_token");

    if (!currentToken) {
      navigate("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const profileResponse = await fetch(`${API}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });

      if (!profileResponse.ok) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      const profile = await profileResponse.json();

      // Only users with the admin role can access this dashboard.
      if (profile.role !== "admin") {
        navigate("/");
        return;
      }

      setAdmin(profile);
      localStorage.setItem("user", JSON.stringify(profile));

      const eventsResponse = await fetch(`${API}/api/events`);

      if (!eventsResponse.ok) {
        throw new Error("Unable to load events.");
      }

      const eventData = await eventsResponse.json();
      setEvents(Array.isArray(eventData) ? eventData : []);
    } catch (err) {
      setError(err.message || "Unable to load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Calculate dashboard statistics from the loaded events.
  const statistics = useMemo(() => {
    return {
      totalEvents: events.length,
      totalSeats: events.reduce(
        (sum, event) => sum + Number(event.total_seats || 0),
        0
      ),
      availableSeats: events.reduce(
        (sum, event) => sum + Number(event.available_seats || 0),
        0
      ),
    };
  }, [events]);

  // Update form values when the administrator types.
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Open the form for creating a new event.
  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setShowForm(true);
    setError("");
    setNotice("");
  }

  
// Convert the API date into the local format required by datetime-local.
function toLocalDateTimeInput(dateValue) {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Open the form with the selected event's existing values.
function openEditForm(event) {
  setEditingId(event.id);

  setForm({
    name: event.name || "",
    event_code: event.event_code || "",
    description: event.description || "",
    image_url: event.image_url || "",
    venue: event.venue || "",
    event_date: toLocalDateTimeInput(event.event_date),
    ticket_price: String(event.ticket_price ?? ""),
    total_seats: String(event.total_seats ?? ""),
  });

  setShowForm(true);
  setError("");
  setNotice("");
}


  // Create or update an event using the backend API.
  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      event_code: form.event_code.trim(),
      description: form.description.trim(),
       image_url: form.image_url.trim() || null,
      venue: form.venue.trim(),
      event_date: form.event_date,
      ticket_price: Number(form.ticket_price),
      total_seats: Number(form.total_seats),
    };

    try {
      const url = editingId
        ? `${API}/api/events/${editingId}`
        : `${API}/api/events`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail || "Unable to save event.")
        );
      }

      setNotice(
        editingId
          ? "Event updated successfully."
          : "New event added successfully."
      );

      setShowForm(false);
      setForm(EMPTY_EVENT);
      setEditingId(null);

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Delete an event after administrator confirmation.
  async function deleteEvent(eventId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API}/api/events/${eventId}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to delete this event."
        );
      }

      setNotice("Event deleted successfully.");
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  // Add more seats to an existing event.
  async function addSeats(eventId) {
    const additionalSeats = Number(seatInputs[eventId]);

    if (!Number.isInteger(additionalSeats) || additionalSeats <= 0) {
      setError("Enter a valid positive number of seats.");
      return;
    }

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API}/api/events/${eventId}/add-seats`,
        {
          method: "POST",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json",
          },
          // The backend endpoint receives the number of additional seats.
          body: JSON.stringify({ seats: additionalSeats }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to add seats."
        );
      }

      setNotice("Seats added successfully.");

      setSeatInputs((previous) => ({
        ...previous,
        [eventId]: "",
      }));

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  // Log out the administrator.
  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-indigo-600 font-semibold">
        Loading admin dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Dashboard navigation */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 py-4 flex flex-wrap justify-between items-center gap-4">
          <Link to="/" className="text-2xl font-extrabold">
            Event<span className="text-violet-600">Ease</span>
            <span className="text-sm font-medium text-slate-400 ml-2">
              Admin
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-600">
              {admin?.name}
            </span>

            <Link
              to="/"
              className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100"
            >
              View Website
            </Link>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-5 py-10">

        {/* Dashboard heading */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-bold text-violet-600 uppercase tracking-wider">
              Administration
            </p>

            <h1 className="text-3xl font-extrabold mt-2">
              Dashboard Overview
            </h1>

            <p className="text-slate-500 mt-2">
              Manage events, ticket availability and event information.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700"
          >
            <Plus size={19} />
            Add New Event
          </button>
        </div>

        {/* Success and error messages */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
            {notice}
          </div>
        )}

        {/* Dashboard statistics */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-10">

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-slate-500 text-sm font-medium">
                  Total Events
                </p>
                <h2 className="text-3xl font-extrabold mt-2">
                  {statistics.totalEvents}
                </h2>
              </div>

              <div className="rounded-xl bg-violet-100 p-4 text-violet-600">
                <CalendarDays size={25} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-slate-500 text-sm font-medium">
                  Total Seats
                </p>
                <h2 className="text-3xl font-extrabold mt-2">
                  {statistics.totalSeats}
                </h2>
              </div>

              <div className="rounded-xl bg-blue-100 p-4 text-blue-600">
                <Ticket size={25} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-slate-500 text-sm font-medium">
                  Available Seats
                </p>
                <h2 className="text-3xl font-extrabold mt-2">
                  {statistics.availableSeats}
                </h2>
              </div>

              <div className="rounded-xl bg-green-100 p-4 text-green-600">
                <Armchair size={25} />
              </div>
            </div>
          </div>
        </section>

        {/* Add and edit event form */}
        {showForm && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-10">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">
                {editingId ? "Edit Event" : "Add New Event"}
              </h2>

              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(EMPTY_EVENT);
                }}
                className="rounded-lg p-2 hover:bg-slate-100"
                aria-label="Close event form"
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid gap-5 md:grid-cols-2">

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Event Name
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={150}
                    placeholder="Enter event name"
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Event Image URL
                  </label>
                  <input
                    type="url"
                    name="image_url"
                    value={form.image_url}
                    onChange={handleChange}
                    placeholder="https://example.com/event-poster.jpg"
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Paste a publicly accessible image URL. Leave blank to use the default image.
                  </p>
                  {form.image_url && (
                    <img
                      src={form.image_url}
                      alt="Event poster preview"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      onLoad={(e) => {
                        e.currentTarget.style.display = "block";
                      }}
                      className="mt-3 h-32 w-full rounded-lg border object-cover"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Event Code
                  </label>
                  <input
                    name="event_code"
                    value={form.event_code}
                    onChange={handleChange}
                    required
                    maxLength={50}
                    placeholder="Example: PMF2027"
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Venue
                  </label>
                  <input
                    name="venue"
                    value={form.venue}
                    onChange={handleChange}
                    required
                    maxLength={200}
                    placeholder="Enter venue"
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Event Date and Time
                  </label>
                  <input
                    type="datetime-local"
                    name="event_date"
                    value={form.event_date}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Ticket Price (₹)
                  </label>
                  <input
                    type="number"
                    name="ticket_price"
                    value={form.ticket_price}
                    onChange={handleChange}
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="999"
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Total Seats
                  </label>
                  <input
                    type="number"
                    name="total_seats"
                    value={form.total_seats}
                    onChange={handleChange}
                    required
                    min="1"
                    step="1"
                    placeholder="200"
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold mb-2">
                    Event Description
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows="4"
                    placeholder="Describe the event..."
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mt-6">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  <Save size={18} />
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Event"
                    : "Save Event"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setForm(EMPTY_EVENT);
                  }}
                  className="rounded-xl bg-slate-100 px-6 py-3 font-semibold hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Events management table */}
        <section className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">

          <div className="flex flex-wrap items-center justify-between gap-4 p-6 border-b">
            <div>
              <h2 className="text-xl font-bold">
                Manage Events
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Add, edit, delete and manage event seats.
              </p>
            </div>

            <button
              onClick={loadDashboard}
              className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {events.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No events found. Click Add New Event to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-sm text-slate-500">
                  <tr>
                    <th className="p-4">Event</th>
                    <th className="p-4">Event Code</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Seats</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50">

                      <td className="p-4">
                        <p className="font-semibold">
                          {event.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {event.venue}
                        </p>
                      </td>

                      <td className="p-4 text-sm">
                        {event.event_code}
                      </td>

                      <td className="p-4 text-sm whitespace-nowrap">
                        {new Date(event.event_date).toLocaleDateString(
                          "en-IN"
                        )}
                      </td>

                      <td className="p-4 text-sm font-semibold">
                        ₹{event.ticket_price}
                      </td>

                      <td className="p-4 text-sm whitespace-nowrap">
                        <span className="font-semibold text-green-600">
                          {event.available_seats}
                        </span>
                        <span className="text-slate-400">
                          {" "}/ {event.total_seats}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditForm(event)}
                            title="Edit event"
                            className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => deleteEvent(event.id)}
                            title="Delete event"
                            className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>

                        {/* Add additional seats */}
                        <div className="flex items-center gap-2 mt-3">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            placeholder="Seats"
                            value={seatInputs[event.id] || ""}
                            onChange={(e) =>
                              setSeatInputs((previous) => ({
                                ...previous,
                                [event.id]: e.target.value,
                              }))
                            }
                            className="w-20 rounded-lg border p-2 text-sm"
                          />

                          <button
                            onClick={() => addSeats(event.id)}
                            className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-100"
                          >
                            Add Seats
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}

export default AdminDashboard;
