import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, StickyNote } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../services/api";

export default function Auth({ mode }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", full_name: "" });

  const submit = async (e) => {
    e.preventDefault();
    try {
      mode === "login" ? await login(form) : await register(form);
      nav("/");
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <div className="auth-wrap">
      <form className="panel auth-card" onSubmit={submit}>
        <div className="auth-brand">
          <span className="logo-mark">
            <StickyNote size={18} />
          </span>
          <h1>MY NOTES</h1>
        </div>
        <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
        <p className="auth-sub">
          {mode === "login"
            ? "Sign in to pick up where you left off."
            : "A few details and you're ready to write."}
        </p>
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        {mode === "register" && (
          <label className="field">
            <span>Full name</span>
            <input
              className="input"
              autoComplete="name"
              placeholder="Full name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <div className="pw-wrap">
            <input
              id="auth-password"
              className="input"
              type={showPw ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="Enter your password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              className="pw-toggle"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>
        <button className="btn block" style={{ marginTop: 16 }}>
          {mode === "login" ? "Login" : "Create account"}
        </button>
        <p className="auth-switch">
          {mode === "login" ? (
            <>
              No account? <Link to="/register">Register</Link>
            </>
          ) : (
            <>
              Have an account? <Link to="/login">Login</Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}