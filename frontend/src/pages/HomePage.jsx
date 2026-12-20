import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";
import SearchBar from "../components/SearchBar.jsx";
import AccommodationCard from "../components/AccommodationCard.jsx";
import StayImage from "../components/StayImage.jsx";
import { errorMessage } from "../services/api.js";

export default function HomePage() {
  const [destinations, setDestinations] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([api.get("/api/accommodations/destinations"), api.get("/api/accommodations/featured")])
      .then(([destinationResponse, featuredResponse]) => {
        setDestinations(destinationResponse.data.data);
        setFeatured(featuredResponse.data.data);
      })
      .catch((error) => setMessage(errorMessage(error, "The catalog could not be loaded.")));
  }, []);

  return (
    <div>
      <section className="relative min-h-[640px] overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?auto=format&fit=crop&w=2000&q=80"
          alt="Desert kasbah at dusk in Morocco"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/fallback.svg";
          }}
        />
        <div className="hero-mask absolute inset-0" />
        <div className="relative mx-auto flex min-h-[640px] max-w-6xl flex-col justify-end px-4 pb-10 pt-24 md:px-6">
          <p className="text-sm uppercase tracking-[0.22em] text-sand/80">Morocco, without the noise</p>
          <h1 className="mt-3 max-w-2xl font-display text-5xl leading-tight text-white md:text-6xl">
            Discover places. Experience more.
          </h1>
          <p className="mt-4 max-w-xl text-sand/85">
            Search riads, hotels, villas and apartments. Availability comes from confirmed reservations stored in MongoDB.
          </p>
          <div className="mt-8">
            <SearchBar cities={destinations.map((item) => item.city)} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.18em] text-tide">Destinations</p>
            <h2 className="mt-2 font-display text-4xl">Popular places</h2>
          </div>
          <Link to="/explore" className="text-sm text-tide">
            Browse the catalog
          </Link>
        </div>
        {message && <p className="mt-6 text-clay">{message}</p>}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {destinations.map((destination) => (
            <Link
              key={destination.city}
              to={`/explore?city=${encodeURIComponent(destination.city)}`}
              className="group relative h-52 overflow-hidden rounded-3xl"
            >
              <StayImage src={destination.image} alt={destination.city} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-0 p-4 text-white">
                <p className="font-display text-2xl">{destination.city}</p>
                <p className="text-sm text-white/80">{destination.accommodations} stays</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 md:px-6">
        <p className="text-sm uppercase tracking-[0.18em] text-tide">Selected stays</p>
        <h2 className="mt-2 font-display text-4xl">Featured accommodations</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((stay) => (
            <AccommodationCard key={stay._id} stay={stay} />
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 grid max-w-6xl gap-6 px-4 md:grid-cols-3 md:px-6">
        {[
          ["Real availability", "A stay is open only when no confirmed reservation overlaps the dates you choose."],
          ["Clear totals", "The server counts the nights and multiplies the nightly rate. The page cannot invent the price."],
          ["A catalog with range", "Prices, types, ratings and equipment vary across ten Moroccan cities so every filter has something to find."],
        ].map(([title, copy]) => (
          <div key={title} className="rounded-3xl border border-line bg-paper p-6">
            <h3 className="font-display text-2xl">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-mist">{copy}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
