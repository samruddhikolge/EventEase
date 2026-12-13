import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, MapPin, Ticket, Minus, Plus, CheckCircle,
} from "lucide-react";

const API = "http://127.0.0.1:8000";

function Booking() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [ticketCategory, setTicketCategory] = useState("General");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    async function loadEvent() {
      try {
        const response = await fetch(`${API}/api/events`);
        if (!response.ok) throw new Error("Could not load events.");

        const events = await response.json();
        const selectedEvent = events.find(
          (item) => String(item.id) === String(eventId)
        );
        if (!selectedEvent) throw new Error("Event not found.");

        setEvent(selectedEvent);

        // Prefer General initially when it has seats; otherwise choose VIP.
        const generalAvailable = Number(
          selectedEvent.general_available_seats ?? selectedEvent.available_seats ?? 0
        );
        const vipAvailable = Number(selectedEvent.vip_available_seats ?? 0);
        setTicketCategory(generalAvailable > 0 ? "General" : vipAvailable > 0 ? "VIP" : "General");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadEvent();
  }, [eventId, navigate]);

  // Read category-specific inventory and price from the event returned by the API.
  const isVip = ticketCategory === "VIP";
  const availableSeats = Number(
    isVip
      ? event?.vip_available_seats ?? 0
      : event?.general_available_seats ?? event?.available_seats ?? 0
  );
  const ticketPrice = Number(
    isVip
      ? event?.vip_price ?? 0
      : event?.general_price ?? event?.ticket_price ?? 0
  );
  const totalPrice = ticketPrice * quantity;

  function changeCategory(category) {
    setTicketCategory(category);
    setQuantity(1);
    setError("");
  }

  async function confirmBooking() {
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    if (availableSeats < 1) {
      setError(`No ${ticketCategory} tickets are currently available.`);
      return;
    }
    if (quantity > availableSeats) {
      setError(`Only ${availableSeats} ${ticketCategory} tickets are available.`);
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/events/${eventId}/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        // The backend determines the price; the client sends category and quantity only.
        body: JSON.stringify({ quantity, ticket_category: ticketCategory }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }
      if (!response.ok) {
        throw new Error(data.detail || "Booking failed. Please try again.");
      }

      setSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading event details...</div>;
  }

  if (error && !event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <p className="text-red-600 mb-4">{error}</p>
        <Link to="/" className="text-indigo-600 font-semibold">Return to home</Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md w-full text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-3">Booking Confirmed!</h1>
          <p className="text-gray-600 mb-6">Your tickets have been booked successfully.</p>
          <div className="bg-gray-50 rounded-xl p-5 text-left space-y-2 mb-6">
            <p><strong>Booking ID:</strong> {success.id}</p>
            <p><strong>Event:</strong> {event.name}</p>
            <p><strong>Ticket Category:</strong> {success.ticket_category || ticketCategory}</p>
            <p><strong>Tickets:</strong> {success.quantity}</p>
            <p><strong>Total:</strong> ₹{Number(success.total_price).toLocaleString("en-IN")}</p>
            <p><strong>Status:</strong> {success.status}</p>
          </div>
          <Link to="/my-bookings" className="block bg-indigo-600 text-white rounded-xl py-3 font-semibold hover:bg-indigo-700">
            View My Bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <Link to="/" className="flex items-center gap-2 text-indigo-600 font-semibold">
            <ArrowLeft size={18} /> Back to Events
          </Link>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold mb-2">Book Your Tickets</h1>
        <p className="text-gray-500 mb-8">Choose your ticket category and quantity.</p>

        <div className="grid md:grid-cols-3 gap-8">
          <section className="md:col-span-2 bg-white rounded-2xl shadow-sm p-6">
            <h2 className="text-xl font-bold mb-5">Event Details</h2>
            <div className="bg-indigo-50 rounded-xl p-6 mb-6">
              <span className="text-sm text-indigo-600 font-semibold">EVENT</span>
              <h2 className="text-2xl font-bold mt-2">{event.name}</h2>
              <p className="text-gray-600 mt-2">{event.description}</p>
            </div>

            <div className="space-y-4 text-gray-700">
              <p className="flex items-center gap-3">
                <CalendarDays className="text-indigo-600" />
                {new Date(event.event_date).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}
              </p>
              <p className="flex items-center gap-3"><MapPin className="text-indigo-600" />{event.venue}</p>
            </div>

            <hr className="my-7" />
            <h3 className="font-bold text-lg mb-4">Select Ticket Category</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                {
                  category: "General",
                  price: Number(event.general_price ?? event.ticket_price ?? 0),
                  seats: Number(event.general_available_seats ?? event.available_seats ?? 0),
                  description: "Standard event entry",
                },
                {
                  category: "VIP",
                  price: Number(event.vip_price ?? 0),
                  seats: Number(event.vip_available_seats ?? 0),
                  description: "Premium event entry",
                },
              ].map((ticket) => (
                <button
                  type="button"
                  key={ticket.category}
                  onClick={() => changeCategory(ticket.category)}
                  disabled={ticket.seats <= 0}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    ticketCategory === ticket.category
                      ? "border-indigo-600 bg-indigo-50"
                      : "border-slate-200 hover:border-indigo-300"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-bold text-lg">{ticket.category}</span>
                    {ticketCategory === ticket.category && <CheckCircle size={18} className="text-indigo-600" />}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{ticket.description}</p>
                  <p className="text-xl font-extrabold mt-3">₹{ticket.price.toLocaleString("en-IN")}</p>
                  <p className="text-sm text-gray-500 mt-1">{ticket.seats} seats available</p>
                </button>
              ))}
            </div>

            <h3 className="font-bold text-lg mt-7 mb-4">Select Ticket Quantity</h3>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-10 h-10 rounded-full border flex items-center justify-center disabled:opacity-40"
              ><Minus size={18} /></button>
              <span className="text-xl font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(availableSeats, q + 1))}
                disabled={quantity >= availableSeats}
                className="w-10 h-10 rounded-full border flex items-center justify-center disabled:opacity-40"
              ><Plus size={18} /></button>
            </div>
            {availableSeats === 0 && <p className="text-red-600 mt-4">This category is sold out.</p>}
          </section>

          <aside className="bg-white rounded-2xl shadow-sm p-6 h-fit">
            <h2 className="text-xl font-bold mb-6">Booking Summary</h2>
            <div className="flex justify-between mb-4 text-gray-600">
              <span>Ticket category</span><span className="font-semibold">{ticketCategory}</span>
            </div>
            <div className="flex justify-between mb-4 text-gray-600">
              <span>Ticket price</span><span>₹{ticketPrice.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between mb-4 text-gray-600">
              <span>Quantity</span><span>{quantity}</span>
            </div>
            <hr className="my-5" />
            <div className="flex justify-between text-lg font-bold mb-6">
              <span>Total</span><span className="text-indigo-600">₹{totalPrice.toLocaleString("en-IN")}</span>
            </div>
            {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
            <button
              onClick={confirmBooking}
              disabled={submitting || availableSeats < 1 || quantity > availableSeats}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >{submitting ? "Processing..." : "Confirm Booking"}</button>
            <p className="text-xs text-gray-400 text-center mt-4">
              The backend calculates the final amount using the selected ticket category.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default Booking;
