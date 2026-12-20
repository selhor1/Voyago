import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDate, formatMoney } from "../utils/format.js";

export default function ReservationsPage() {
  const { user, ready } = useAuth();
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [guestEmail, setGuestEmail] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");

  const email = user?.email || lookupEmail;

  function load(targetEmail = email) {
    if (!targetEmail) return;
    setLoading(true);
    api
      .get(`/api/reservations/user/${encodeURIComponent(targetEmail)}`)
      .then((response) => {
        setRows(response.data.data);
        setMessage("");
      })
      .catch((error) => setMessage(errorMessage(error)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (ready && user) load(user.email);
  }, [ready, user]);

  function lookup(event) {
    event.preventDefault();
    const next = guestEmail.trim().toLowerCase();
    setLookupEmail(next);
    load(next);
  }

  async function cancel(id) {
    try {
      await api.patch(`/api/reservations/${id}/cancel`, user ? {} : { email: lookupEmail });
      load();
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  if (!ready) return <p className="px-6 py-16 text-center">Loading…</p>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <h1 className="font-display text-5xl">My reservations</h1>
      <p className="mt-2 text-mist">Confirmed stays block the same dates. Cancelling releases them.</p>
      {!user && (
        <form onSubmit={lookup} className="mt-8 space-y-3 rounded-3xl bg-paper p-6">
          <p>Look up a guest booking with the email entered on the stay page, or sign in to use your account.</p>
          <label className="block text-sm">
            Email
            <input
              required
              type="email"
              value={guestEmail}
              onChange={(event) => setGuestEmail(event.target.value)}
              className="mt-1 w-full rounded-xl border border-line px-3 py-2"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm text-sand">
              Find reservations
            </button>
            <Link to="/login" className="rounded-full border border-line px-4 py-2 text-sm">
              Sign in
            </Link>
          </div>
        </form>
      )}
      {message && <p className="mt-4 text-clay">{message}</p>}
      {loading && <p className="mt-6 text-mist">Loading reservations…</p>}
      {email && !loading && rows.length === 0 && !message && (
        <p className="mt-8 text-mist">No reservations yet for {email}.</p>
      )}
      <div className="mt-6 space-y-4">
        {rows.map((row) => (
          <article key={row._id} className="rounded-3xl border border-line bg-paper p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-tide">{row.reference}</p>
                <h2 className="font-display text-2xl">{row.accommodation.name}</h2>
                <p className="text-sm text-mist">{row.accommodation.city}, {row.accommodation.country}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs ${row.status === "CONFIRMED" ? "bg-tide/10 text-tide" : "bg-sand text-mist"}`}>
                {row.status}
              </span>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <div>Check-in: {formatDate(row.checkIn)}</div>
              <div>Check-out: {formatDate(row.checkOut)}</div>
              <div>Guests: {row.guests}</div>
              <div>Total: {formatMoney(row.totalPrice)}</div>
            </dl>
            {row.status === "CONFIRMED" && (
              <button type="button" onClick={() => cancel(row._id)} className="mt-4 rounded-full border border-line px-4 py-2 text-sm">
                Cancel reservation
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
