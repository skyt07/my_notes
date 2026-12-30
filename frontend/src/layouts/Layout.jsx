import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  StickyNote,
  Folder,
  Bell,
  Archive,
  Trash2,
  Settings,
  Menu,
  Search,
  LogOut,
  UserPlus,
  StickyNote as LogoNote,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { remindersApi } from "../services/api";

const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/notes", "My Notes", StickyNote],
  ["/folders", "Folders", Folder],
  ["/reminders", "Reminders", Bell],
  ["/archive", "Archive", Archive],
  ["/trash", "Trash", Trash2],
  ["/settings", "Settings", Settings],
];

export default function Layout() {
  const { user, logout, isGuest } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [due, setDue] = useState([]);

  useEffect(() => {
    const f = () =>
      remindersApi
        .due()
        .then((r) => setDue(r.data))
        .catch(() => {});
    f();
    const t = setInterval(f, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="layout">
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="logo">
          <span className="logo-mark">
            <LogoNote size={16} />
          </span>
          MY NOTES
        </div>
        <nav className="nav">
          {links.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-user">
          <div className="avatar">
            {isGuest
              ? "G"
              : (user?.full_name || user?.email || "?")[0].toUpperCase()}
          </div>
          <div className="side-user-text">
            {isGuest ? (
              <>
                <b>Guest</b>
                <small>Browse without an account</small>
              </>
            ) : (
              <>
                <b>{user?.full_name || "User"}</b>
                <small title={user?.email}>{user?.email}</small>
              </>
            )}
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <button
            className="btn secondary hamburger"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
          >
            <Menu size={18} />
          </button>
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              className="search"
              placeholder="Search notes…"
              aria-label="Search notes"
              onKeyDown={(e) =>
                e.key === "Enter" &&
                nav(`/search?q=${encodeURIComponent(e.target.value)}`)
              }
            />
          </div>
          <span className="bell" title="Due reminders" aria-label="Due reminders">
            <Bell size={20} />
            {due.length > 0 && <b>{due.length}</b>}
          </span>
          {isGuest ? (
            <button
              className="btn"
              onClick={() => nav("/register")}
              title="You are browsing as a guest. Create an account to keep your notes."
            >
              <UserPlus size={16} /> Create account
            </button>
          ) : (
            <button
              className="btn secondary"
              onClick={() => {
                logout();
                nav("/login");
              }}
              title="Sign out of your account"
            >
              <LogOut size={16} /> Logout
            </button>
          )}
        </div>
        {due.length > 0 && (
          <div className="panel due-banner">
            <div className="due-head">
              <Bell size={16} />
              <b>Due reminders</b>
            </div>
            <div className="due-list">
              {due.map((r) => (
                <div key={r.id} className="due-item">
                  <span>{r.title}</span>
                  <small>{new Date(r.remind_at).toLocaleString()}</small>
                </div>
              ))}
            </div>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}