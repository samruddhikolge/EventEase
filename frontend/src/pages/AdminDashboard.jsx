import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays, Ticket, Users, Plus, Pencil, Trash2, LogOut, RefreshCw,
  X, Save, Armchair,
} from "lucide-react";

const API = "http://127.0.0.1:8000";

const EMPTY_EVENT = {
  name: "", event_code: "", description: "", image_url: "", venue: "",
  event_date: "", category: "Other", vip_price: "", vip_total_seats: "",
  general_price: "", general_total_seats: "",
};

function toLocalDateTimeInput(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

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

  const token = localStorage.getItem("access_token");
  const authHeaders = { Authorization: `Bearer ${token}` };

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
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (!profileResponse.ok) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      const profile = await profileResponse.json();
      if (profile.role !== "admin") {
        navigate("/");
        return;
      }
      setAdmin(profile);
      localStorage.setItem("user", JSON.stringify(profile));

      const eventsResponse = await fetch(`${API}/api/events`);
      if (!eventsResponse.ok) throw new Error("Unable to load events.");
      const data = await eventsResponse.json();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const statistics = useMemo(() => ({
    totalEvents: events.length,
    totalSeats: events.reduce((sum, event) =>
      sum + Number(event.vip_total_seats || 0) + Number(event.general_total_seats ?? event.total_seats ?? 0), 0),
    availableSeats: events.reduce((sum, event) =>
      sum + Number(event.vip_available_seats || 0) + Number(event.general_available_seats ?? event.available_seats ?? 0), 0),
    vipSeats: events.reduce((sum, event) => sum + Number(event.vip_total_seats || 0), 0),
    generalSeats: events.reduce((sum, event) =>
      sum + Number(event.general_total_seats ?? event.total_seats ?? 0), 0),
  }), [events]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setShowForm(true);
    setError("");
    setNotice("");
  }

  function openEditForm(event) {
    setEditingId(event.id);
    setForm({
      name: event.name || "",
      event_code: event.event_code || "",
      description: event.description || "",
      image_url: event.image_url || "",
      venue: event.venue || "",
      event_date: toLocalDateTimeInput(event.event_date),
      category: event.category || "Other",
      vip_price: String(event.vip_price ?? ""),
      vip_total_seats: String(event.vip_total_seats ?? 0),
      general_price: String(event.general_price ?? event.ticket_price ?? ""),
      general_total_seats: String(event.general_total_seats ?? event.total_seats ?? ""),
    });
    setShowForm(true);
    setError("");
    setNotice("");
  }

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
      category: form.category,
      vip_price: Number(form.vip_price),
      vip_total_seats: Number(form.vip_total_seats),
      general_price: Number(form.general_price),
      general_total_seats: Number(form.general_total_seats),
      // Aggregate compatibility fields for the existing event API.
      ticket_price: Number(form.general_price),
      total_seats: Number(form.vip_total_seats) + Number(form.general_total_seats),
    };

    if (payload.vip_total_seats < 0 || payload.general_total_seats < 1 ||
        payload.vip_price < 0 || payload.general_price <= 0) {
      setError("Enter valid prices and seat counts. General seats must be at least 1; VIP seats can be 0.");
      setSaving(false);
      return;
    }

    try {
      const url = editingId ? `${API}/api/events/${editingId}` : `${API}/api/events`;
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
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
        throw new Error(typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail || "Unable to save event."));
      }

      setNotice(editingId ? "Event updated successfully." : "New event added successfully.");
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

  async function deleteEvent(eventId) {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/api/events/${eventId}`, {
        method: "DELETE", headers: authHeaders,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Unable to delete this event.");
      setNotice("Event deleted successfully.");
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-indigo-600 font-semibold">Loading admin dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 py-4 flex flex-wrap justify-between items-center gap-4">
          <Link to="/" className="text-2xl font-extrabold">
            Event<span className="text-violet-600">Ease</span>
            <span className="text-sm font-medium text-slate-400 ml-2">Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-600">{admin?.name}</span>
            <Link to="/" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100">View Website</Link>
            <button onClick={handleLogout} className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-bold text-violet-600 uppercase tracking-wider">Administration</p>
            <h1 className="text-3xl font-extrabold mt-2">Dashboard Overview</h1>
            <p className="text-slate-500 mt-2">Manage events, VIP and General ticket inventory.</p>
          </div>
          <button onClick={openAddForm} className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700">
            <Plus size={19} /> Add New Event
          </button>
        </div>

        {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
        {notice && <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">{notice}</div>}

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-10">
          {[
            { label: "Total Events", value: statistics.totalEvents, icon: <CalendarDays size={25} />, color: "violet" },
            { label: "Total Seats", value: statistics.totalSeats, icon: <Ticket size={25} />, color: "blue" },
            { label: "VIP Seats", value: statistics.vipSeats, icon: <Users size={25} />, color: "amber" },
            { label: "General Seats", value: statistics.generalSeats, icon: <Armchair size={25} />, color: "green" },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-slate-500 text-sm font-medium">{item.label}</p>
                  <h2 className="text-3xl font-extrabold mt-2">{item.value}</h2>
                </div>
                <div className={`rounded-xl p-4 ${
                  item.color === "violet" ? "bg-violet-100 text-violet-600" :
                  item.color === "blue" ? "bg-blue-100 text-blue-600" :
                  item.color === "amber" ? "bg-amber-100 text-amber-600" :
                  "bg-green-100 text-green-600"
                }`}>{item.icon}</div>
              </div>
            </div>
          ))}
        </section>

        {showForm && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-10">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">{editingId ? "Edit Event" : "Add New Event"}</h2>
              <button onClick={() => { setShowForm(false); setEditingId(null); setForm(EMPTY_EVENT); }} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Close event form"><X /></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid gap-5 md:grid-cols-2">
                {[
                  ["name", "Event Name", "text", "Enter event name"],
                  ["image_url", "Event Image URL", "url", "https://example.com/poster.jpg"],
                  ["event_code", "Event Code", "text", "Example: PMF2027"],
                  ["venue", "Venue", "text", "Enter venue"],
                ].map(([name, label, type, placeholder]) => (
                  <div key={name}>
                    <label className="block text-sm font-semibold mb-2">{label}</label>
                    <input name={name} type={type} value={form[name]} onChange={handleChange}
                      required={name !== "image_url"} placeholder={placeholder}
                      className="w-full rounded-xl border p-3 outline-none focus:border-violet-500" />
                  </div>
                ))}

                <div>
                  <label className="block text-sm font-semibold mb-2">Event Date and Time</label>
                  <input type="datetime-local" name="event_date" value={form.event_date} onChange={handleChange} required
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500" />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Event Category</label>
                  <select name="category" value={form.category} onChange={handleChange} required
                    className="w-full rounded-xl border p-3 outline-none focus:border-violet-500">
                    {["Music", "Sports", "Comedy", "Art", "Technology", "Workshops", "Theatre", "Other"].map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">Customers can use this category to filter events.</p>
                </div>

                <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <h3 className="font-bold text-amber-900 mb-4">VIP Ticket Configuration</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold mb-2">VIP Price (₹)</label>
                      <input type="number" name="vip_price" value={form.vip_price} onChange={handleChange} min="0" step="0.01" required
                        className="w-full rounded-xl border p-3" placeholder="2500" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2">VIP Total Seats</label>
                      <input type="number" name="vip_total_seats" value={form.vip_total_seats} onChange={handleChange} min="0" step="1" required
                        className="w-full rounded-xl border p-3" placeholder="50" />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 rounded-xl border border-indigo-200 bg-indigo-50 p-5">
                  <h3 className="font-bold text-indigo-900 mb-4">General Ticket Configuration</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold mb-2">General Price (₹)</label>
                      <input type="number" name="general_price" value={form.general_price} onChange={handleChange} min="0.01" step="0.01" required
                        className="w-full rounded-xl border p-3" placeholder="999" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2">General Total Seats</label>
                      <input type="number" name="general_total_seats" value={form.general_total_seats} onChange={handleChange} min="1" step="1" required
                        className="w-full rounded-xl border p-3" placeholder="200" />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold mb-2">Event Description</label>
                  <textarea name="description" value={form.description} onChange={handleChange} rows="4"
                    placeholder="Describe the event..." className="w-full rounded-xl border p-3 outline-none focus:border-violet-500" />
                </div>
                {form.image_url && (
                  <div className="md:col-span-2">
                    <p className="text-sm font-semibold mb-2">Poster Preview</p>
                    <img src={form.image_url} alt="Event poster preview" className="h-36 w-full rounded-lg border object-cover"
                      onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 mt-6">
                <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                  <Save size={18} /> {saving ? "Saving..." : editingId ? "Update Event" : "Save Event"}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setForm(EMPTY_EVENT); }}
                  className="rounded-xl bg-slate-100 px-6 py-3 font-semibold hover:bg-slate-200">Cancel</button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 p-6 border-b">
            <div>
              <h2 className="text-xl font-bold">Manage Events</h2>
              <p className="text-sm text-slate-500 mt-1">View category-wise ticket pricing and seat availability.</p>
            </div>
            <button onClick={loadDashboard} className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-50">
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {events.length === 0 ? (
            <div className="p-12 text-center text-slate-500">No events found. Click Add New Event to create one.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-sm text-slate-500">
                  <tr>
                    <th className="p-4">Event</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">VIP (Price / Available)</th>
                    <th className="p-4">General (Price / Available)</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <p className="font-semibold">{event.name}</p>
                        <p className="text-xs text-slate-500">{event.venue}</p>
                        <p className="text-xs text-slate-400">{event.event_code}</p>
                      </td>
                      <td className="p-4 text-sm whitespace-nowrap">{new Date(event.event_date).toLocaleDateString("en-IN")}</td>
                      <td className="p-4 text-sm"><span className="rounded-full bg-violet-50 px-3 py-1 font-semibold text-violet-700">{event.category || "Other"}</span></td>
                      <td className="p-4 text-sm">
                        <p className="font-semibold">₹{Number(event.vip_price || 0).toLocaleString("en-IN")}</p>
                        <p className="text-slate-500">{event.vip_available_seats ?? 0} / {event.vip_total_seats ?? 0}</p>
                      </td>
                      <td className="p-4 text-sm">
                        <p className="font-semibold">₹{Number(event.general_price ?? event.ticket_price ?? 0).toLocaleString("en-IN")}</p>
                        <p className="text-slate-500">{event.general_available_seats ?? event.available_seats ?? 0} / {event.general_total_seats ?? event.total_seats ?? 0}</p>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEditForm(event)} title="Edit event" className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"><Pencil size={17} /></button>
                          <button onClick={() => deleteEvent(event.id)} title="Delete event" className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"><Trash2 size={17} /></button>
                        </div>
                        <p className="text-xs text-slate-400 mt-2">Total: {Number(event.vip_total_seats || 0) + Number(event.general_total_seats ?? event.total_seats ?? 0)} seats</p>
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
