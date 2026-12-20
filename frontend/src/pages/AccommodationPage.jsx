import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, Star } from "lucide-react";
import api, { errorMessage } from "../services/api.js";
import StayImage from "../components/StayImage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDate, formatMoney, nightsBetween, todayIso } from "../utils/format.js";

export default function AccommodationPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [stay, setStay] = useState(null);
  const [photo, setPhoto] = useState(0);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("error");
  const [reservation, setReservation] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    checkIn: "",
    checkOut: "",
    guests: "2",
    guestName: "",
    guestEmail: "",
  });
  const [review, setReview] = useState({ rating: "5", comment: "" });

  useEffect(() => {
    setStatus("loading");
    api
      .get(`/api/accommodations/${id}`)
      .then((response) => {
        setStay(response.data.data);
        setStatus("ready");
      })
      .catch((error) => {
        setStatus("error");
        setMessage(errorMessage(error, "This stay could not be loaded."));
      });
  }, [id]);

  useEffect(() => {
    if (user) {
      setForm((current) => ({
        ...current,
        guestName: user.name,
        guestEmail: user.email,
      }));
    }
  }, [user]);

  const nights = nightsBetween(form.checkIn, form.checkOut);
  const estimated = useMemo(() => (stay && nights ? nights * stay.pricePerNight : 0), [stay, nights]);

  function refreshAvailability() {
    if (!stay || !form.checkIn || !form.checkOut || nights < 1) {
      setAvailability(null);
      return Promise.resolve();
    }
    return api
      .get(`/api/accommodations/${stay._id}/availability`, {
        params: { checkIn: form.checkIn, checkOut: form.checkOut, guests: form.guests },
      })
      .then((response) => setAvailability(response.data.data))
      .catch((error) => setAvailability({ available: false, message: errorMessage(error) }));
  }

  useEffect(() => {
    if (!stay || !form.checkIn || !form.checkOut || nights < 1) {
      setAvailability(null);
      return undefined;
    }
    const handle = setTimeout(() => {
      refreshAvailability();
    }, 250);
    return () => clearTimeout(handle);
  }, [stay, form.checkIn, form.checkOut, form.guests, nights]);

  function updateStayField(name, value) {
    setReservation(null);
    setNotice("");
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function reserve(event) {
    event.preventDefault();
    if (submitting || reservation) return;
    setNotice("");
    setNoticeTone("error");
    setSubmitting(true);
    try {
      const response = await api.post("/api/reservations", {
        accommodationId: stay._id,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: Number(form.guests),
        guestName: form.guestName,
        guestEmail: form.guestEmail,
      });
      setReservation(response.data.data);
      setAvailability((current) => (current ? { ...current, available: true } : current));
      setNotice("Reservation confirmed.");
      setNoticeTone("success");
    } catch (error) {
      setReservation(null);
      setNotice(errorMessage(error));
      setNoticeTone("error");
      await refreshAvailability();
    } finally {
      setSubmitting(false);
    }
  }

  async function sendReview(event) {
    event.preventDefault();
    setNotice("");
    setNoticeTone("error");
    try {
      await api.post("/api/reviews", {
        accommodationId: stay._id,
        rating: Number(review.rating),
        comment: review.comment,
        guestName: form.guestName || user?.name,
        guestEmail: form.guestEmail || user?.email,
      });
      const response = await api.get(`/api/accommodations/${stay._id}`);
      setStay(response.data.data);
      setReview({ rating: "5", comment: "" });
      setNotice("Thank you. Your review is stored and the average was updated.");
      setNoticeTone("success");
    } catch (error) {
      setNotice(errorMessage(error));
      setNoticeTone("error");
    }
  }

  if (status === "loading") return <p className="px-6 py-20 text-center text-mist">Loading the stay…</p>;
  if (status === "error") return <p className="px-6 py-20 text-center text-clay">{message}</p>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
        <StayImage src={stay.images[photo]} alt={stay.name} className="h-[420px] w-full rounded-3xl object-cover" />
        <div className="grid grid-cols-2 gap-3">
          {stay.images.slice(0, 4).map((image, index) => (
            <button key={image + index} type="button" onClick={() => setPhoto(index)} className={`overflow-hidden rounded-2xl ${photo === index ? "ring-2 ring-tide" : ""}`}>
              <StayImage src={image} alt="" className="h-32 w-full object-cover md:h-[204px]" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <p className="text-sm uppercase tracking-[0.16em] text-tide">{stay.type}</p>
          <h1 className="mt-2 font-display text-5xl">{stay.name}</h1>
          <p className="mt-3 inline-flex items-center gap-2 text-mist">
            <MapPin size={16} /> {stay.location.address}, {stay.location.country}
          </p>
          <p className="mt-2 inline-flex items-center gap-2">
            <Star size={16} className="fill-clay text-clay" />
            {Number(stay.rating.average).toFixed(1)} · {stay.rating.count} ratings
          </p>
          <p className="mt-6 max-w-2xl leading-7 text-ink/90">{stay.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
            <div className="rounded-2xl bg-paper p-3"><dt className="text-mist">Guests</dt><dd>{stay.capacity}</dd></div>
            <div className="rounded-2xl bg-paper p-3"><dt className="text-mist">Bedrooms</dt><dd>{stay.bedrooms}</dd></div>
            <div className="rounded-2xl bg-paper p-3"><dt className="text-mist">Bathrooms</dt><dd>{stay.bathrooms}</dd></div>
            <div className="rounded-2xl bg-paper p-3"><dt className="text-mist">Host</dt><dd>{stay.host.name}{stay.host.verified ? " · verified" : ""}</dd></div>
          </dl>
          <h2 className="mt-8 font-display text-2xl">Equipment</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {stay.amenities.map((amenity) => (
              <li key={amenity} className="rounded-full bg-paper px-3 py-1 text-sm">{amenity}</li>
            ))}
          </ul>
          <h2 className="mt-8 font-display text-2xl">House rules</h2>
          <ul className="mt-3 space-y-1 text-sm text-mist">
            <li>Check-in from {stay.rules.checkIn}. Check-out by {stay.rules.checkOut}.</li>
            <li>{stay.rules.smokingAllowed ? "Smoking is allowed." : "No smoking."}</li>
            <li>{stay.rules.petsAllowed ? "Pets are welcome." : "Pets are not allowed."}</li>
          </ul>
          <h2 className="mt-8 font-display text-2xl">Reviews</h2>
          <div className="mt-4 space-y-3">
            {stay.reviews?.length ? stay.reviews.map((item) => (
              <article key={item._id} className="rounded-2xl bg-paper p-4">
                <p className="text-sm">{item.user.name} · {item.rating}/5 · {formatDate(item.createdAt)}</p>
                <p className="mt-2">{item.comment}</p>
              </article>
            )) : <p className="text-sm text-mist">No written reviews yet. The rating may still include imported scores.</p>}
          </div>
          <form onSubmit={sendReview} className="mt-4 space-y-3 rounded-2xl border border-line p-4">
            <label className="block text-sm">
              Rating
              <select value={review.rating} onChange={(event) => setReview((current) => ({ ...current, rating: event.target.value }))} className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2">
                {[5, 4, 3, 2, 1].map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              Comment
              <textarea required minLength={5} value={review.comment} onChange={(event) => setReview((current) => ({ ...current, comment: event.target.value }))} className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2" rows={3} />
            </label>
            <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm text-sand">Publish review</button>
          </form>
        </div>

        <aside className="h-max rounded-3xl border border-line bg-paper p-5 shadow-card lg:sticky lg:top-24">
          <p className="font-display text-3xl">{formatMoney(stay.pricePerNight)} <span className="text-base text-mist">/ night</span></p>
          <form onSubmit={reserve} className="mt-4 space-y-3">
            <label className="block text-sm">Check-in
              <input required type="date" min={todayIso()} value={form.checkIn} onChange={(event) => updateStayField("checkIn", event.target.value)} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">Check-out
              <input required type="date" min={form.checkIn || todayIso()} value={form.checkOut} onChange={(event) => updateStayField("checkOut", event.target.value)} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">Guests
              <input required type="number" min="1" max={stay.capacity} value={form.guests} onChange={(event) => updateStayField("guests", event.target.value)} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
            {!user && (
              <>
                <label className="block text-sm">Name
                  <input required value={form.guestName} onChange={(event) => setForm({ ...form, guestName: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
                </label>
                <label className="block text-sm">Email
                  <input required type="email" value={form.guestEmail} onChange={(event) => setForm({ ...form, guestEmail: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
                </label>
              </>
            )}
            <div className="rounded-2xl bg-sand p-3 text-sm">
              <p>{nights || 0} night{nights === 1 ? "" : "s"} × {formatMoney(stay.pricePerNight)}</p>
              <p className="mt-1 font-medium">Total {formatMoney(availability?.totalPrice ?? estimated)}</p>
              {reservation ? (
                <p className="mt-2 text-tide">Your reservation is confirmed for these dates.</p>
              ) : availability ? (
                <p className={`mt-2 ${availability.available ? "text-tide" : "text-clay"}`}>
                  {availability.available ? "These dates are available." : availability.message || "These dates are already reserved."}
                </p>
              ) : null}
            </div>
            <button type="submit" disabled={submitting || Boolean(reservation)} className="w-full rounded-2xl bg-tide py-3 text-white hover:bg-tide-dark disabled:opacity-60">
              {reservation ? "Reserved" : submitting ? "Reserving…" : "Reserve"}
            </button>
          </form>
          {notice && <p className={`mt-3 text-sm ${noticeTone === "success" ? "text-tide" : "text-clay"}`}>{notice}</p>}
          {reservation && (
            <div className="mt-4 rounded-2xl bg-tide/10 p-3 text-sm">
              <p className="font-medium">Reservation {reservation.reference}</p>
              <p className="mt-1">{formatDate(reservation.checkIn)} – {formatDate(reservation.checkOut)}</p>
              <p>Status {reservation.status} · {formatMoney(reservation.totalPrice)}</p>
              <Link to="/reservations" className="mt-2 inline-block text-tide">View my reservations</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
