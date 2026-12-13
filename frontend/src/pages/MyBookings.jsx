import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, MapPin, Ticket, XCircle, CheckCircle, RefreshCw,
} from "lucide-react";

const API = "http://127.0.0.1:8000";

function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadBookings() {
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [bookingResponse, eventResponse] = await Promise.all([
        fetch(`${API}/api/bookings/me`, { headers }),
        fetch(`${API}/api/events`),
      ]);

      if (bookingResponse.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }
      if (!bookingResponse.ok) throw new Error("Unable to load your bookings.");
      if (!eventResponse.ok) throw new Error("Unable to load event details.");

      const [bookingData, eventData] = await Promise.all([
        bookingResponse.json(),
        eventResponse.json(),
      ]);
      setBookings(Array.isArray(bookingData) ? bookingData : []);
      setEvents(Array.isArray(eventData) ? eventData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function cancelBooking(bookingId) {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    const token = localStorage.getItem("access_token");

    setCancellingId(bookingId);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${API}/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }
      if (!response.ok) throw new Error(data.detail || "Cancellation failed.");

      setMessage(`Booking #${bookingId} cancelled successfully.`);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  function getEvent(eventId) {
    return events.find((event) => event.id === eventId);
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading your bookings...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <Link to="/" className="flex items-center gap-2 text-indigo-600 font-semibold">
            <ArrowLeft size={18} /> Back to Home
          </Link>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Bookings</h1>
            <p className="text-gray-500 mt-2">View and manage your event tickets.</p>
          </div>
          <button onClick={loadBookings} className="flex items-center gap-2 border rounded-xl px-4 py-2 bg-white hover:bg-gray-50">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {error && <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-5">{error}</div>}
        {message && <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-5">{message}</div>}

        {bookings.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
            <Ticket className="w-14 h-14 text-indigo-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">No bookings yet</h2>
            <p className="text-gray-500 mb-6">You haven't booked any events.</p>
            <Link to="/" className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold">
              Explore Events
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((booking) => {
              const event = getEvent(booking.event_id);
              const cancelled = booking.status === "cancelled";
              const category = booking.ticket_category || "General";

              return (
                <div key={booking.id} className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex flex-wrap justify-between gap-4 mb-5">
                    <div>
                      <p className="text-sm text-gray-400">BOOKING ID</p>
                      <h2 className="text-lg font-bold">#{booking.id}</h2>
                    </div>
                    <span className={`h-fit px-4 py-2 rounded-full text-sm font-semibold ${
                      cancelled ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                    }`}>{cancelled ? "Cancelled" : "Confirmed"}</span>
                  </div>

                  <div className="border-t border-b py-5">
                    <h3 className="text-xl font-bold mb-3">{event?.name || `Event #${booking.event_id}`}</h3>
                    {event && (
                      <div className="space-y-2 text-gray-500 text-sm">
                        <p className="flex items-center gap-2">
                          <CalendarDays size={16} />
                          {new Date(event.event_date).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}
                        </p>
                        <p className="flex items-center gap-2"><MapPin size={16} />{event.venue}</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-5">
                    <div>
                      <p className="text-sm text-gray-400">Ticket Category</p>
                      <p className={`inline-block mt-1 px-3 py-1 rounded-full text-sm font-bold ${
                        category === "VIP" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"
                      }`}>{category}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Tickets</p>
                      <p className="font-bold">{booking.quantity}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Total Amount</p>
                      <p className="font-bold">₹{Number(booking.total_price).toLocaleString("en-IN")}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Status</p>
                      <p className="font-bold capitalize">{booking.status}</p>
                    </div>
                  </div>

                  {!cancelled && (
                    <button
                      onClick={() => cancelBooking(booking.id)}
                      disabled={cancellingId === booking.id}
                      className="flex items-center gap-2 bg-red-50 text-red-600 px-5 py-3 rounded-xl font-semibold hover:bg-red-100 disabled:opacity-50"
                    >
                      <XCircle size={18} />
                      {cancellingId === booking.id ? "Cancelling..." : "Cancel Booking"}
                    </button>
                  )}
                  {cancelled && (
                    <p className="flex items-center gap-2 text-gray-500 text-sm">
                      <CheckCircle size={16} /> This booking has been cancelled.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default MyBookings;
