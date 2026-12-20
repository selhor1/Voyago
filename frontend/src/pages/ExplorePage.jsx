import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../services/api.js";
import AccommodationCard from "../components/AccommodationCard.jsx";

const sorts = [
  { value: "rating_desc", label: "Highest rating" },
  { value: "price_asc", label: "Lowest price" },
  { value: "price_desc", label: "Highest price" },
];

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState({ cities: [], types: [], amenities: [] });
  const [result, setResult] = useState({ data: [], meta: { total: 0, page: 1, pages: 0 } });
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [filters, setFilters] = useState({
    city: params.get("city") || "",
    checkIn: params.get("checkIn") || "",
    checkOut: params.get("checkOut") || "",
    guests: params.get("guests") || "",
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    type: params.get("type") || "",
    minRating: params.get("minRating") || "",
    amenities: params.get("amenities") ? params.get("amenities").split(",") : [],
    sort: params.get("sort") || "rating_desc",
    page: Number(params.get("page") || 1),
  });

  useEffect(() => {
    api.get("/api/accommodations/meta").then((response) => setMeta(response.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const query = {
      city: filters.city,
      checkIn: filters.checkIn,
      checkOut: filters.checkOut,
      guests: filters.guests,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      type: filters.type,
      minRating: filters.minRating,
      amenities: filters.amenities.join(","),
      sort: filters.sort,
      page: filters.page,
      limit: 9,
    };
    const next = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value) next.set(key, String(value));
    });
    setParams(next, { replace: true });

    const requestParams = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== "" && value != null)
    );
    setStatus("loading");
    api
      .get("/api/accommodations/search", { params: requestParams })
      .then((response) => {
        setResult(response.data);
        setStatus("ready");
        setMessage("");
      })
      .catch((error) => {
        setStatus("error");
        setMessage(errorMessage(error));
      });
  }, [filters, setParams]);

  function update(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value, page: 1 }));
  }

  function toggleAmenity(amenity) {
    setFilters((current) => {
      const amenities = current.amenities.includes(amenity)
        ? current.amenities.filter((item) => item !== amenity)
        : [...current.amenities, amenity];
      return { ...current, amenities, page: 1 };
    });
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:px-6 lg:grid-cols-[280px_1fr]">
      <aside className="h-max space-y-4 rounded-3xl border border-line bg-paper p-4">
        <div>
          <h1 className="font-display text-3xl">Explore</h1>
          <p className="mt-1 text-sm text-mist">Filters run against MongoDB.</p>
        </div>
        <label className="block text-sm">
          Destination
          <select name="city" value={filters.city} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-3 py-2 text-ink">
            <option value="">All destinations</option>
            {(filters.city && !meta.cities.includes(filters.city) ? [filters.city, ...meta.cities] : meta.cities).map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            Check-in
            <input type="date" name="checkIn" value={filters.checkIn} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-2 py-2" />
          </label>
          <label className="text-sm">
            Check-out
            <input type="date" name="checkOut" value={filters.checkOut} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-2 py-2" />
          </label>
        </div>
        <label className="block text-sm">
          Guests
          <input type="number" min="1" max="30" name="guests" value={filters.guests} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-3 py-2" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            Min price
            <input type="number" min="0" name="minPrice" value={filters.minPrice} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-3 py-2" />
          </label>
          <label className="text-sm">
            Max price
            <input type="number" min="0" name="maxPrice" value={filters.maxPrice} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-3 py-2" />
          </label>
        </div>
        <label className="block text-sm">
          Type
          <select name="type" value={filters.type} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-3 py-2">
            <option value="">All types</option>
            {meta.types.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Minimum rating
          <select name="minRating" value={filters.minRating} onChange={update} className="mt-1 w-full rounded-xl border border-line bg-sand px-3 py-2">
            <option value="">Any rating</option>
            {[3, 3.5, 4, 4.5].map((rating) => (
              <option key={rating} value={rating}>
                {rating}+
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="text-sm">Equipment</legend>
          <div className="mt-2 grid max-h-48 gap-1 overflow-auto pr-1 text-sm">
            {meta.amenities.map((amenity) => (
              <label key={amenity} className="flex items-center gap-2">
                <input type="checkbox" checked={filters.amenities.includes(amenity)} onChange={() => toggleAmenity(amenity)} />
                {amenity}
              </label>
            ))}
          </div>
        </fieldset>
        <button
          type="button"
          className="text-sm text-tide"
          onClick={() =>
            setFilters({
              city: "",
              checkIn: "",
              checkOut: "",
              guests: "",
              minPrice: "",
              maxPrice: "",
              type: "",
              minRating: "",
              amenities: [],
              sort: "rating_desc",
              page: 1,
            })
          }
        >
          Clear filters
        </button>
      </aside>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-mist">
            {status === "ready" ? `${result.meta.total} stays` : "Searching stays…"}
          </p>
          <label className="text-sm">
            Sort
            <select
              name="sort"
              value={filters.sort}
              onChange={update}
              className="ml-2 rounded-xl border border-line bg-paper px-3 py-2"
            >
              {sorts.map((sort) => (
                <option key={sort.value} value={sort.value}>
                  {sort.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {status === "error" && (
          <div className="mt-6 rounded-2xl border border-clay/30 bg-paper p-4 text-clay">
            {message}
            <button type="button" className="ml-3 underline" onClick={() => setFilters((current) => ({ ...current }))}>
              Retry
            </button>
          </div>
        )}
        {status === "ready" && result.data.length === 0 && (
          <div className="mt-6 rounded-3xl border border-dashed border-line bg-paper p-10 text-center">
            <p className="font-display text-3xl">No stays match</p>
            <p className="mt-2 text-sm text-mist">Widen the price range or remove a piece of equipment.</p>
          </div>
        )}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {result.data.map((stay) => (
            <AccommodationCard key={stay._id} stay={stay} />
          ))}
        </div>
        {result.meta.pages > 1 && (
          <div className="mt-6 flex items-center justify-between text-sm">
            <button
              type="button"
              disabled={filters.page <= 1}
              className="rounded-full border border-line px-4 py-2 disabled:opacity-40"
              onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
            >
              Previous
            </button>
            <span>
              Page {result.meta.page} of {result.meta.pages}
            </span>
            <button
              type="button"
              disabled={filters.page >= result.meta.pages}
              className="rounded-full border border-line px-4 py-2 disabled:opacity-40"
              onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
