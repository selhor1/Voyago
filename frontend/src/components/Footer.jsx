import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-end md:justify-between md:px-6">
        <div>
          <p className="font-display text-2xl">Voyago</p>
          <p className="mt-2 max-w-md text-sm text-mist">
            Discover places. Experience more. A simulated reservation platform for stays across Morocco.
          </p>
        </div>
        <div className="flex gap-5 text-sm text-mist">
          <Link to="/explore">Explore</Link>
          <Link to="/reservations">Reservations</Link>
          <Link to="/about">About</Link>
        </div>
      </div>
    </footer>
  );
}
