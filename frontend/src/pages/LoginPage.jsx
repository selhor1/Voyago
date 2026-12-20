import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { errorMessage } from "../services/api.js";

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    try {
      const user = mode === "login"
        ? await login(form.email, form.password)
        : await register(form);
      navigate(user.role === "admin" ? "/admin" : "/reservations");
    } catch (error) {
      setMessage(errorMessage(error, "Sign-in failed."));
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 md:grid-cols-2 md:px-6">
      <div>
        <h1 className="font-display text-5xl">{mode === "login" ? "Welcome back" : "Create an account"}</h1>
        <p className="mt-3 text-mist">
          Demo authentication for the project. Passwords are hashed. This is not production-grade identity management.
        </p>
        <div className="mt-6 space-y-2 rounded-3xl bg-paper p-5 text-sm">
          <p><span className="text-mist">Traveler</span> demo@voyago.com · Demo1234!</p>
          <p><span className="text-mist">Admin</span> admin@voyago.com · Admin1234!</p>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-3 rounded-3xl border border-line bg-paper p-6">
        {mode === "register" && (
          <label className="block text-sm">Name
            <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
          </label>
        )}
        <label className="block text-sm">Email
          <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
        </label>
        <label className="block text-sm">Password
          <input required type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
        </label>
        {message && <p className="text-sm text-clay">{message}</p>}
        <button type="submit" className="w-full rounded-2xl bg-tide py-3 text-white">{mode === "login" ? "Sign in" : "Create account"}</button>
        <button type="button" className="w-full text-sm text-mist" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "Need an account? Register" : "Already registered? Sign in"}
        </button>
      </form>
    </div>
  );
}
