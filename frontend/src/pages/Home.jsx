
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  MapPin,
  CalendarDays,
  Ticket,
  Music2,
  Trophy,
  Mic2,
  Palette,
  ArrowRight,
  Menu,
  X,
  Sparkles,
  LoaderCircle,
  AlertCircle,
  UserCircle,
  LogOut,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

const categories = [
  { name: "All Events", icon: Sparkles },
  { name: "Music", icon: Music2 },
  { name: "Comedy", icon: Mic2 },
  { name: "Sports", icon: Trophy },
  { name: "Art", icon: Palette },
  { name: "Technology", icon: Ticket },
  { name: "Workshops", icon: CalendarDays },
  { name: "Theatre", icon: Mic2 },
  { name: "Other", icon: Sparkles },
];

// Default poster shown when an event has no image URL or its image cannot load.
const DEFAULT_EVENT_IMAGE =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900";

function getEventImage(event) {
  return event.image_url || DEFAULT_EVENT_IMAGE;
}

// Format event date and time using Indian Standard Time.
// Display the event's stored local date and time.
// Do not force another timezone conversion.
function formatDate(date) {
  if (!date) return "Date to be announced";

  const eventDate = new Date(date);

  if (Number.isNaN(eventDate.getTime())) {
    return "Date to be announced";
  }

  return eventDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function Home() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Events");
  const [mobileMenu, setMobileMenu] = useState(false);

  // Fetch and verify the logged-in user's profile.
  useEffect(() => {
    async function fetchProfile() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setUser(null);
        setProfileLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("user");
          setUser(null);
          return;
        }

        const userData = await response.json();

        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      } catch (err) {
        console.error("Profile fetching failed:", err);
        setUser(null);
      } finally {
        setProfileLoading(false);
      }
    }

    fetchProfile();
  }, []);

  // Fetch events from FastAPI.
  useEffect(() => {
    async function fetchEvents() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/events`);

        if (!response.ok) {
          throw new Error("Unable to load events.");
        }

        const data = await response.json();
        setEvents(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Event fetching failed:", err);

        setError(
          "Could not connect to the server. Please make sure the backend is running."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
  }, []);

  // Search events by name, venue or event code.
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (event.name || "").toLowerCase().includes(searchText) ||
        (event.venue || "").toLowerCase().includes(searchText) ||
        (event.event_code || "").toLowerCase().includes(searchText);

      // Match the selected category against the category returned by the backend.
      const matchesCategory =
        selectedCategory === "All Events" ||
        (event.category || "Other").toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [events, search, selectedCategory]);

  // Logout.
  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");

    setUser(null);
    setMobileMenu(false);
    navigate("/");
  }

  // Check login before opening booking page.
  function handleBookNow(event) {
    if (!user || !localStorage.getItem("access_token")) {
      navigate("/login");
      return;
    }

    navigate(`/book/${event.id}`);
  }

  return (
    <div className="min-h-screen bg-[#f8f9fc] text-slate-900">

      {/* NAVIGATION BAR */}
      <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-xl bg-violet-600 p-2 text-white">
              <Ticket size={23} />
            </div>

            <span className="text-xl font-extrabold">
              Event<span className="text-violet-600">Ease</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#home" className="font-medium text-violet-600">
              Home
            </a>

            <a
              href="#events"
              className="font-medium text-slate-600 hover:text-violet-600"
            >
              Explore Events
            </a>

            <a
              href="#categories"
              className="font-medium text-slate-600 hover:text-violet-600"
            >
              Categories
            </a>
          </div>

          {/* DESKTOP USER NAVIGATION */}
          <div className="hidden items-center gap-3 md:flex">
            {profileLoading ? (
              <LoaderCircle className="animate-spin text-violet-600" />
            ) : user ? (
              <>
                <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-4 py-2">
                  <UserCircle size={20} className="text-violet-600" />

                  <span className="font-semibold text-slate-700">
                    Hi, {user.name}
                  </span>
                </div>

                {/* My Bookings - visible to logged-in users */}
                <Link
                  to="/my-bookings"
                  className="rounded-xl px-4 py-2 font-semibold text-violet-600 hover:bg-violet-50"
                >
                  My Bookings
                </Link>

                {/* Admin Dashboard - visible only to admins */}
                {user.role === "admin" && (
                  <Link
                    to="/admin"
                    className="rounded-xl px-4 py-2 font-semibold text-violet-600 hover:bg-violet-50"
                  >
                    Admin Dashboard
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 font-semibold hover:bg-slate-200"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="rounded-xl bg-violet-600 px-5 py-2.5 font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            className="md:hidden"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>

        {/* MOBILE NAVIGATION */}
        {mobileMenu && (
          <div className="border-t bg-white px-5 py-5 md:hidden">
            <div className="flex flex-col gap-4">

              <a
                href="#home"
                onClick={() => setMobileMenu(false)}
              >
                Home
              </a>

              <a
                href="#events"
                onClick={() => setMobileMenu(false)}
              >
                Explore Events
              </a>

              <a
                href="#categories"
                onClick={() => setMobileMenu(false)}
              >
                Categories
              </a>

              {profileLoading ? (
                <p className="text-sm text-slate-500">
                  Checking account...
                </p>
              ) : user ? (
                <>
                  <p className="font-semibold text-violet-600">
                    Welcome, {user.name}
                  </p>

                  {/* My Bookings - mobile */}
                  <Link
                    to="/my-bookings"
                    onClick={() => setMobileMenu(false)}
                    className="font-semibold text-violet-600"
                  >
                    My Bookings
                  </Link>

                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenu(false)}
                    >
                      Admin Dashboard
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="text-left font-semibold text-red-600"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenu(false)}
                  >
                    Login
                  </Link>

                  <Link
                    to="/register"
                    onClick={() => setMobileMenu(false)}
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* HERO SECTION */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">

          <div className="text-white">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm">
              <Sparkles size={16} />
              Discover experiences around you
            </span>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Make plans.
              <br />
              Make memories.
              <br />
              <span className="text-purple-200">
                Book your next event.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-purple-100">
              Find concerts, comedy shows, sports and amazing experiences.
              Your next favourite event is just a click away.
            </p>

            <div className="mt-9 flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-2xl sm:flex-row">
              <div className="flex flex-1 items-center gap-3 px-3">
                <Search className="shrink-0 text-violet-600" />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search events or locations..."
                  className="w-full bg-transparent py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>

              <a
                href="#events"
                className="rounded-xl bg-violet-600 px-7 py-3 text-center font-semibold text-white hover:bg-violet-700"
              >
                Find Events
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 text-sm text-purple-100">
              <span>✓ Easy booking</span>
              <span>✓ Simple cancellation</span>
              <span>✓ Discover local events</span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <img
              src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200"
              alt="People enjoying a live event"
              className="h-[430px] w-full rounded-3xl object-cover shadow-2xl"
            />

            <div className="absolute -bottom-6 -left-8 rounded-2xl bg-white p-5 shadow-xl">
              <p className="text-sm text-slate-500">
                Your next experience
              </p>

              <p className="mt-1 font-bold text-slate-900">
                Starts right here ✨
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section
        id="categories"
        className="mx-auto max-w-7xl px-5 py-14 lg:px-8"
      >
        <div className="mb-7">
          <p className="font-semibold text-violet-600">
            EXPLORE BY INTEREST
          </p>

          <h2 className="mt-2 text-3xl font-extrabold">
            What are you in the mood for?
          </h2>
        </div>

        <div className="flex flex-wrap gap-3">
          {categories.map(({ name, icon: Icon }) => (
            <button
              key={name}
              onClick={() => setSelectedCategory(name)}
              className={`flex items-center gap-2 rounded-full border px-5 py-3 font-semibold transition ${
                selectedCategory === name
                  ? "border-violet-600 bg-violet-600 text-white shadow-lg shadow-violet-200"
                  : "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-600"
              }`}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </div>

      </section>

      {/* UPCOMING EVENTS */}
      <section
        id="events"
        className="mx-auto max-w-7xl px-5 pb-20 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-semibold text-violet-600">
              DON'T MISS OUT
            </p>

            <h2 className="mt-2 text-3xl font-extrabold">
              Upcoming events
            </h2>

            <p className="mt-2 text-slate-500">
              Find something exciting to do next.
            </p>
          </div>

          <span className="text-sm font-medium text-slate-500">
            {filteredEvents.length} events found
          </span>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-3 py-20 text-violet-600">
            <LoaderCircle className="animate-spin" size={25} />
            <span className="font-medium">Loading events...</span>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle className="mx-auto text-red-500" size={35} />

            <p className="mt-3 font-semibold text-red-700">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-red-600 px-5 py-2 text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && filteredEvents.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <Search className="mx-auto text-slate-400" size={35} />

            <h3 className="mt-4 text-xl font-bold">
              No events found
            </h3>

            <p className="mt-2 text-slate-500">
              Try another search or check back later.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setSelectedCategory("All Events");
              }}
              className="mt-5 font-semibold text-violet-600"
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && !error && filteredEvents.length > 0 && (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {filteredEvents.map((event, index) => (
              <article
                key={event.id}
                className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={getEventImage(event)}
                    alt={event.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_EVENT_IMAGE;
                    }}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-700 shadow">
                    {event.category || "Other"}
                  </span>
                </div>

                <div className="p-5">
                  <h3 className="text-lg font-bold">
                    {event.name}
                  </h3>

                  <div className="mt-4 space-y-2 text-sm text-slate-500">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={16} className="text-violet-600" />
                      {formatDate(event.event_date)}
                    </p>

                    <p className="flex items-center gap-2">
                      <MapPin size={16} className="text-violet-600" />
                      {event.venue}
                    </p>

                    <p className="text-xs text-slate-400">
                      {event.available_seats} seats available
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-xs text-slate-400">
                        Starting from
                      </p>

                      <p className="text-xl font-extrabold">
                        ₹{event.ticket_price}
                      </p>
                    </div>

                    <button
                      onClick={() => handleBookNow(event)}
                      className="flex items-center gap-2 rounded-xl bg-violet-50 px-4 py-2.5 text-sm font-bold text-violet-700 hover:bg-violet-600 hover:text-white"
                    >
                      Book Now <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center lg:px-8">
          <div>
            <h2 className="text-xl font-extrabold">
              Event<span className="text-violet-400">Ease</span>
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Discover. Book. Experience.
            </p>
          </div>

          <p className="text-sm text-slate-400">
            © 2026 EventEase. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
