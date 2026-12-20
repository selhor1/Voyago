export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <p className="text-sm uppercase tracking-[0.18em] text-tide">About Voyago</p>
      <h1 className="mt-2 font-display text-5xl">A reservation platform built on documents.</h1>
      <div className="mt-6 space-y-4 leading-7 text-ink/90">
        <p>
          Voyago is an academic project for the NoSQL Databases module. Travelers search stays in Morocco, check whether the dates are free, and create a simulated reservation. Nothing is charged.
        </p>
        <p>
          Accommodation documents embed location, rating, host and house rules, and they keep amenities and photographs in arrays. Reservations keep a copy of the stay name and city so the booking still reads correctly if the listing later changes. Reviews and users are separate collections that point back to an accommodation or stand on their own.
        </p>
        <p>
          Overlapping confirmed reservations are rejected inside a MongoDB transaction. Check-in counts, check-out does not: a guest may arrive on the day another guest leaves. Cancelled reservations do not block the calendar.
        </p>
        <p>
          Sign-in uses a hashed password and a JSON Web Token. It is a classroom demonstration, not a production identity system. The demo traveler is demo@voyago.com and the demo administrator is admin@voyago.com.
        </p>
      </div>
    </div>
  );
}
