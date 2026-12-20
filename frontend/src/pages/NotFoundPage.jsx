import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="px-6 py-24 text-center">
      <h1 className="font-display text-5xl">This page is not on the map.</h1>
      <Link to="/" className="mt-6 inline-block text-tide">Back home</Link>
    </div>
  );
}
