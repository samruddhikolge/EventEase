
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ticket, User, Mail, Lock, Eye, EyeOff } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Registration failed.");
      }

      setSuccess("Account created successfully! Redirecting to login...");

      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-100 to-indigo-100 px-5 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl sm:p-10">

        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <div className="rounded-xl bg-violet-600 p-2 text-white">
            <Ticket size={24} />
          </div>
          <span className="text-2xl font-extrabold">
            Event<span className="text-violet-600">Ease</span>
          </span>
        </Link>

        <h1 className="text-center text-3xl font-extrabold">
          Create your account
        </h1>
        <p className="mt-2 text-center text-slate-500">
          Join EventEase and discover amazing experiences.
        </p>

        {error && (
          <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold">Full name</label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4">
              <User size={19} className="text-slate-400" />
              <input
                required
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                className="w-full py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Email address</label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4">
              <Mail size={19} className="text-slate-400" />
              <input
                required
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Password</label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4">
              <Lock size={19} className="text-slate-400" />
              <input
                required
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                className="w-full py-3 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full rounded-xl bg-violet-600 py-3.5 font-bold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-violet-600">
            Login
          </Link>
        </p>

        <Link to="/" className="mt-5 block text-center text-sm text-slate-400 hover:text-violet-600">
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
