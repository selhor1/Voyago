import { Link } from "react-router-dom";
import { Star, Users } from "lucide-react";
import StayImage from "./StayImage.jsx";
import { formatMoney } from "../utils/format.js";

export default function AccommodationCard({ stay }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-paper shadow-card transition hover:-translate-y-0.5">
      <StayImage src={stay.images?.[0]} alt={stay.name} className="h-52 w-full object-cover" />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl leading-tight">{stay.name}</h3>
            <p className="text-sm text-mist">
              {stay.location.city}, {stay.location.country}
            </p>
          </div>
          <p className="inline-flex items-center gap-1 text-sm">
            <Star size={14} className="fill-clay text-clay" />
            {Number(stay.rating?.average || 0).toFixed(1)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-mist">
          <span className="rounded-full bg-sand px-2 py-1">{stay.type}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-1">
            <Users size={12} /> {stay.capacity} guests
          </span>
          {stay.amenities?.slice(0, 2).map((amenity) => (
            <span key={amenity} className="rounded-full bg-sand px-2 py-1">
              {amenity}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <p>
            <span className="font-medium">{formatMoney(stay.pricePerNight)}</span>
            <span className="text-sm text-mist"> / night</span>
          </p>
          <Link to={`/accommodations/${stay._id}`} className="rounded-full bg-ink px-3 py-1.5 text-sm text-sand">
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}
