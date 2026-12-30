import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authApi, settingsApi, errMsg } from "../services/api";
import { COLORS } from "../components/Notes";
import { User, KeyRound, Palette, UserPlus } from "lucide-react";

export default function Settings() {
  const { user, logout, setUser, isGuest } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [profile, setProfile] = useState({ full_name: user?.full_name || "" });
  const [pw, setPw] = useState({ current_password: "", new_password: "" });
  const [prefs, setPrefs] = useState({
    theme: "light",
    notifications_enabled: true,
    default_note_color: "yellow",
  });

  useEffect(() => {
    settingsApi
      .get()
      .then((r) => setPrefs(r.data))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
  }, [prefs.theme]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      const r = await authApi.profile(profile);
      setUser(r.data);
      setMsg("Profile saved");
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const savePw = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      await authApi.changePassword(pw);
      setPw({ current_password: "", new_password: "" });
      setMsg("Password changed");
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const savePrefs = async () => {
    setErr("");
    setMsg("");
    try {
      setPrefs((await settingsApi.update(prefs)).data);
      setMsg("Preferences saved");
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Manage your profile and preferences.</p>
        </div>
      </div>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      {msg && (
        <p className="msg success" role="status">
          {msg}
        </p>
      )}
      <form className="panel" onSubmit={saveProfile} style={{ marginBottom: 14 }}>
        <div className="panel-head">
          <span className="icon-badge">
            <User size={18} />
          </span>
          <h3>Profile</h3>
        </div>
        <label className="field">
          <span>Full name</span>
          <input
            className="input"
            value={profile.full_name}
            onChange={(e) => setProfile({ full_name: e.target.value })}
            placeholder="Full name"
          />
        </label>
        <button className="btn" style={{ marginTop: 12 }}>
          Save profile
        </button>
      </form>
      <form className="panel" onSubmit={savePw} style={{ marginBottom: 14 }}>
        <div className="panel-head">
          <span className="icon-badge">
            <KeyRound size={18} />
          </span>
          <h3>Change password</h3>
        </div>
        <label className="field">
          <span>Current password</span>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            value={pw.current_password}
            onChange={(e) =>
              setPw({ ...pw, current_password: e.target.value })
            }
          />
        </label>
        <label className="field">
          <span>New password</span>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={pw.new_password}
            onChange={(e) => setPw({ ...pw, new_password: e.target.value })}
          />
        </label>
        <button className="btn" style={{ marginTop: 12 }}>
          Change password
        </button>
      </form>
      <div className="panel">
        <div className="panel-head">
          <span className="icon-badge">
            <Palette size={18} />
          </span>
          <h3>Preferences</h3>
        </div>
        <div className="row">
          <label className="field" style={{ marginTop: 0, flex: "1 1 200px" }}>
            <span>Theme</span>
            <select
              className="input"
              value={prefs.theme}
              onChange={(e) => setPrefs({ ...prefs, theme: e.target.value })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label className="field" style={{ marginTop: 0, flex: "1 1 200px" }}>
            <span>Default note color</span>
            <select
              className="input"
              value={prefs.default_note_color}
              onChange={(e) =>
                setPrefs({ ...prefs, default_note_color: e.target.value })
              }
            >
              {COLORS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="check" style={{ marginTop: 24 }}>
            <input
              type="checkbox"
              checked={prefs.notifications_enabled}
              onChange={(e) =>
                setPrefs({ ...prefs, notifications_enabled: e.target.checked })
              }
            />
            Notifications
          </label>
          <button className="btn" onClick={savePrefs}>
            Save preferences
          </button>
          {isGuest ? (
            <button
              className="btn"
              onClick={() => nav("/register")}
              title="You are browsing as a guest. Create an account to keep your notes."
            >
              <UserPlus size={16} /> Create account
            </button>
          ) : (
            <button className="btn secondary" onClick={logout}>
              Logout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}