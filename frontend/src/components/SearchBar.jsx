import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, MapPin, Search, Users } from "lucide-react";
import { todayIso } from "../utils/format.js";

const empty = { city: "Marrakech", checkIn: "", checkOut: "", guests: "2" };

function cityOptions(cities, current) {
  const options = [...cities];
  if (current && !options.includes(current)) options.unshift(current);
  return options;
}

export default function SearchBar({ initial = empty, cities = [], compact = false }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...empty, ...initial });
  const [message, setMessage] = useState("");

  useEffect(() => {
    setForm((current) => ({ ...current, ...initial }));
  }, [initial.city, initial.checkIn, initial.checkOut, initial.guests]);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function submit(event) {
    event.preventDefault();
    if ((form.checkIn && !form.checkOut) || (!form.checkIn && form.checkOut)) {
      setMessage("Choose both dates, or leave both empty.");
      return;
    }
    if (form.checkIn && form.checkOut && form.checkOut <= form.checkIn) {
      setMessage("Check-out must be after check-in.");
      return;
    }
    setMessage("");
    const params = new URLSearchParams();
    if (form.city) params.set("city", form.city);
    if (form.checkIn) params.set("checkIn", form.checkIn);
    if (form.checkOut) params.set("checkOut", form.checkOut);
    if (form.guests) params.set("guests", form.guests);
    navigate(`/explore?${params.toString()}`);
  }

  return (
    <form onSubmit={submit} className={`rounded-3xl bg-paper p-3 shadow-card ${compact ? "" : "md:p-4"}`}>
      <div className="grid gap-2 md:grid-cols-[1.4fr_1fr_1fr_0.7fr_auto]">
        <label className="flex items-center gap-2 rounded-2xl bg-sand px-3 py-2">
          <MapPin size={16} className="text-tide" />
          <span className="sr-only">Destination</span>
          <select
            name="city"
            value={form.city}
            onChange={update}
            className="w-full bg-transparent text-ink outline-none"
          >
            <option value="">All destinations</option>
            {cityOptions(cities, form.city).map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 rounded-2xl bg-sand px-3 py-2">
          <Calendar size={16} className="text-tide" />
          <span className="sr-only">Check-in</span>
          <input type="date" name="checkIn" min={todayIso()} value={form.checkIn} onChange={update} className="w-full bg-transparent outline-none" />
        </label>
        <label className="flex items-center gap-2 rounded-2xl bg-sand px-3 py-2">
          <Calendar size={16} className="text-tide" />
          <span className="sr-only">Check-out</span>
          <input type="date" name="checkOut" min={form.checkIn || todayIso()} value={form.checkOut} onChange={update} className="w-full bg-transparent outline-none" />
        </label>
        <label className="flex items-center gap-2 rounded-2xl bg-sand px-3 py-2">
          <Users size={16} className="text-tide" />
          <span className="sr-only">Guests</span>
          <input type="number" min="1" max="30" name="guests" value={form.guests} onChange={update} className="w-full bg-transparent outline-none" />
        </label>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-tide px-5 py-3 text-sm font-medium text-white hover:bg-tide-dark">
          <Search size={16} />
          Search
        </button>
      </div>
      {message && <p className="px-2 pt-2 text-sm text-clay">{message}</p>}
    </form>
  );
}
