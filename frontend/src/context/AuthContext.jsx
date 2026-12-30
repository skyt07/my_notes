import { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../services/api";

const Ctx = createContext(null);
const GUEST_ID_KEY = "guest_id";
const GUEST_FLAG = "is_guest";

function getGuestId() {
  let guestId = localStorage.getItem(GUEST_ID_KEY);
  if (!guestId) {
    guestId =
      crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(GUEST_ID_KEY, guestId);
  }
  return guestId;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(
    () => localStorage.getItem(GUEST_FLAG) === "1",
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("token");
        if (token) {
          setUser((await authApi.me()).data);
          return;
        }
        // No session yet: start (or resume) a guest account so the
        // app is usable without logging in.
        const r = await authApi.guest(getGuestId());
        localStorage.setItem("token", r.data.access_token);
        localStorage.setItem(GUEST_FLAG, "1");
        setIsGuest(true);
        setUser((await authApi.me()).data);
      } catch {
        // Stay signed out; the user can log in or register.
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (d) => {
    const r = await authApi.login(d);
    localStorage.setItem("token", r.data.access_token);
    localStorage.removeItem(GUEST_ID_KEY);
    localStorage.removeItem(GUEST_FLAG);
    setIsGuest(false);
    setUser((await authApi.me()).data);
  };

  const register = async (d) => {
    const r = await authApi.register(d);
    localStorage.setItem("token", r.data.access_token);
    localStorage.removeItem(GUEST_ID_KEY);
    localStorage.removeItem(GUEST_FLAG);
    setIsGuest(false);
    setUser((await authApi.me()).data);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setIsGuest(false);
    setUser(null);
  };

  return (
    <Ctx.Provider
      value={{ user, isGuest, loading, login, register, logout, setUser }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
