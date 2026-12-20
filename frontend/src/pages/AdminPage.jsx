import { useEffect, useState } from "react";
import api, { errorMessage } from "../services/api.js";
import { formatDate, formatMoney } from "../utils/format.js";

const emptyForm = {
  name: "",
  description: "",
  city: "Marrakech",
  country: "Morocco",
  address: "",
  latitude: "31.6295",
  longitude: "-7.9811",
  type: "Riad",
  pricePerNight: "650",
  capacity: "4",
  bedrooms: "2",
  bathrooms: "1",
  amenities: "WiFi, Breakfast",
  images: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80",
  hostName: "Voyago Host",
  hostVerified: true,
  smokingAllowed: false,
  petsAllowed: false,
  checkIn: "15:00",
  checkOut: "11:00",
  isActive: true,
};

function toPayload(form) {
  return {
    name: form.name,
    description: form.description,
    location: {
      city: form.city,
      country: form.country,
      address: form.address,
      coordinates: {
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      },
    },
    type: form.type,
    pricePerNight: Number(form.pricePerNight),
    capacity: Number(form.capacity),
    bedrooms: Number(form.bedrooms),
    bathrooms: Number(form.bathrooms),
    amenities: form.amenities.split(",").map((item) => item.trim()).filter(Boolean),
    images: form.images.split(",").map((item) => item.trim()).filter(Boolean),
    host: { name: form.hostName, verified: Boolean(form.hostVerified) },
    rules: {
      smokingAllowed: Boolean(form.smokingAllowed),
      petsAllowed: Boolean(form.petsAllowed),
      checkIn: form.checkIn,
      checkOut: form.checkOut,
    },
    isActive: Boolean(form.isActive),
  };
}

function fromStay(stay) {
  return {
    name: stay.name,
    description: stay.description,
    city: stay.location.city,
    country: stay.location.country,
    address: stay.location.address,
    latitude: String(stay.location.coordinates.latitude),
    longitude: String(stay.location.coordinates.longitude),
    type: stay.type,
    pricePerNight: String(stay.pricePerNight),
    capacity: String(stay.capacity),
    bedrooms: String(stay.bedrooms),
    bathrooms: String(stay.bathrooms),
    amenities: stay.amenities.join(", "),
    images: stay.images.join(", "),
    hostName: stay.host.name,
    hostVerified: stay.host.verified,
    smokingAllowed: stay.rules.smokingAllowed,
    petsAllowed: stay.rules.petsAllowed,
    checkIn: stay.rules.checkIn,
    checkOut: stay.rules.checkOut,
    isActive: stay.isActive,
  };
}

async function loadAllStays() {
  const first = await api.get("/api/accommodations/search", {
    params: { page: 1, limit: 120, includeInactive: true, sort: "rating_desc" },
  });
  const stays = [...first.data.data];
  for (let page = 2; page <= first.data.meta.pages; page += 1) {
    const next = await api.get("/api/accommodations/search", {
      params: { page, limit: 120, includeInactive: true, sort: "rating_desc" },
    });
    stays.push(...next.data.data);
  }
  return stays.sort((left, right) => left.name.localeCompare(right.name));
}

export default function AdminPage() {
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [stats, setStats] = useState(null);
  const [stays, setStays] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const [overviewResponse, destinationResponse, statsResponse, stayResponse, reservationResponse] = await Promise.all([
        api.get("/api/statistics/overview"),
        api.get("/api/statistics/destinations"),
        api.get("/api/statistics/reservations"),
        loadAllStays(),
        api.get("/api/reservations"),
      ]);
      setOverview(overviewResponse.data.data);
      setDestinations(destinationResponse.data.data);
      setStats(statsResponse.data.data);
      setStays(stayResponse);
      setReservations(reservationResponse.data.data);
    } catch (error) {
      setMessage(errorMessage(error, "The dashboard could not be loaded."));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveStay(event) {
    event.preventDefault();
    try {
      const payload = toPayload(form);
      if (editingId) {
        await api.put(`/api/accommodations/${editingId}`, payload);
      } else {
        await api.post("/api/accommodations", payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  async function removeStay(id) {
    try {
      const response = await api.delete(`/api/accommodations/${id}`);
      setMessage(response.data.data.deleted ? "Accommodation deleted." : "Accommodation hidden because it still has upcoming confirmed reservations.");
      await load();
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.patch(`/api/reservations/${id}/status`, { status });
      await load();
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="font-display text-5xl">Admin dashboard</h1>
      <p className="mt-2 text-mist">Figures below come from MongoDB aggregations. Demo authentication is not production identity management.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {["overview", "accommodations", "reservations"].map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={`rounded-full px-4 py-2 text-sm capitalize ${tab === item ? "bg-ink text-sand" : "bg-paper"}`}>
            {item}
          </button>
        ))}
      </div>
      {message && <p className="mt-4 text-sm text-clay">{message}</p>}

      {tab === "overview" && overview && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Accommodations", overview.totalAccommodations],
              ["Reservations", overview.totalReservations],
              ["Confirmed", overview.confirmedReservations],
              ["Cancelled", overview.cancelledReservations],
              ["Average rating", overview.averageRating],
              ["Confirmed revenue", formatMoney(overview.confirmedRevenue)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-3xl bg-paper p-4">
                <p className="text-sm text-mist">{label}</p>
                <p className="mt-2 font-display text-3xl">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-3xl bg-paper p-5">
              <h2 className="font-display text-2xl">Average rating by destination</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {destinations.map((item) => (
                  <li key={item.city} className="flex justify-between">
                    <span>{item.city}</span>
                    <span>{item.averageRating} · {item.accommodations} stays</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-3xl bg-paper p-5">
              <h2 className="font-display text-2xl">Reservation statistics</h2>
              <p className="mt-2 text-sm text-mist">{stats?.reservations || 0} reservations · {formatMoney(stats?.revenue || 0)} confirmed revenue</p>
              <h3 className="mt-4 text-sm text-mist">Most reserved stays</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {(stats?.topAccommodations || []).map((item) => (
                  <li key={String(item.accommodationId)} className="flex justify-between gap-3">
                    <span>{item.name}</span>
                    <span>{item.reservations}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mt-4 text-sm text-mist">Popular destinations</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {overview.popularDestinations.map((item) => (
                  <li key={item.city} className="flex justify-between">
                    <span>{item.city}</span>
                    <span>{item.reservations}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {tab === "accommodations" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <form onSubmit={saveStay} className="h-max space-y-2 rounded-3xl bg-paper p-4">
            <h2 className="font-display text-2xl">{editingId ? "Edit accommodation" : "Create accommodation"}</h2>
            {[
              ["name", "Name"],
              ["description", "Description"],
              ["city", "City"],
              ["address", "Address"],
              ["pricePerNight", "Price per night"],
              ["capacity", "Capacity"],
              ["bedrooms", "Bedrooms"],
              ["bathrooms", "Bathrooms"],
              ["amenities", "Amenities, comma separated"],
              ["images", "Image URLs, comma separated"],
              ["hostName", "Host name"],
            ].map(([name, label]) => (
              <label key={name} className="block text-sm">
                {label}
                {name === "description" ? (
                  <textarea required value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" rows={3} />
                ) : (
                  <input required value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
                )}
              </label>
            ))}
            <label className="block text-sm">
              Type
              <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="mt-1 w-full rounded-xl border border-line px-3 py-2">
                {["Hotel", "Riad", "Apartment", "Villa", "Guesthouse", "Hostel"].map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
              Active
            </label>
            <div className="flex gap-2">
              <button type="submit" className="rounded-full bg-tide px-4 py-2 text-sm text-white">{editingId ? "Save changes" : "Create"}</button>
              {editingId && (
                <button type="button" className="text-sm" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
                  Cancel edit
                </button>
              )}
            </div>
          </form>
          <div className="space-y-3">
            {stays.map((stay) => (
              <article key={stay._id} className="rounded-2xl border border-line bg-paper p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{stay.name}</h3>
                    <p className="text-sm text-mist">{stay.location.city} · {stay.type} · {formatMoney(stay.pricePerNight)}{stay.isActive ? "" : " · hidden"}</p>
                  </div>
                  <div className="flex gap-2 text-sm">
                    <button type="button" onClick={() => { setEditingId(stay._id); setForm(fromStay(stay)); }}>Edit</button>
                    <button type="button" className="text-clay" onClick={() => removeStay(stay._id)}>Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "reservations" && (
        <div className="mt-6 space-y-3">
          {reservations.map((row) => (
            <article key={row._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper p-4">
              <div>
                <p className="text-xs text-tide">{row.reference}</p>
                <p className="font-medium">{row.accommodation.name}</p>
                <p className="text-sm text-mist">{row.user.email} · {formatDate(row.checkIn)} – {formatDate(row.checkOut)} · {formatMoney(row.totalPrice)}</p>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span>{row.status}</span>
                {row.status === "CONFIRMED" ? (
                  <button type="button" onClick={() => updateStatus(row._id, "CANCELLED")} className="rounded-full border border-line px-3 py-1">Cancel</button>
                ) : (
                  <button type="button" onClick={() => updateStatus(row._id, "CONFIRMED")} className="rounded-full border border-line px-3 py-1">Confirm again</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
