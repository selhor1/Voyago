import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { to: "/", label: "Home" },
  { to: "/explore", label: "Explore" },
  { to: "/reservations", label: "My Reservations" },
  { to: "/about", label: "About" },
];

export default function Navbar() {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function signOut() {
    logout();
    setOpen(false);
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-sand/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
        <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-tide text-sm font-semibold text-sand">V</span>
          <span className="font-display text-xl tracking-tight">Voyago</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-mist md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) => (isActive ? "text-ink" : "hover:text-ink")}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {user?.role === "admin" && (
            <Link to="/admin" className="text-sm text-tide hover:text-tide-dark">
              Admin
            </Link>
          )}
          {!ready ? null : user ? (
            <button type="button" onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-sm">
              <LogOut size={15} />
              {user.name.split(" ")[0]}
            </button>
          ) : (
            <Link to="/login" className="rounded-full bg-ink px-4 py-2 text-sm text-sand">
              Sign in
            </Link>
          )}
        </div>
        <button type="button" className="md:hidden" onClick={() => setOpen((value) => !value)} aria-label="Open menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-line px-4 py-4 md:hidden">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === "/"} onClick={() => setOpen(false)} className="block text-ink">
              {link.label}
            </NavLink>
          ))}
          {user?.role === "admin" && (
            <Link to="/admin" onClick={() => setOpen(false)} className="block text-tide">
              Admin
            </Link>
          )}
          {!ready ? null : user ? (
            <button type="button" onClick={signOut} className="text-sm">
              Sign out
            </button>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)} className="block">
              Sign in
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
