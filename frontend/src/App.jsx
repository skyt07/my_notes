import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./layouts/Layout";
import Dashboard from "./pages/Dashboard";
import Notes from "./pages/Notes";
import Folders from "./pages/Folders";
import Reminders from "./pages/Reminders";
import ArchiveTrash from "./pages/ArchiveTrash";
import Search from "./pages/Search";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";

function Loading() {
  return (
    <div className="page-loading">
      <span className="spinner" role="status" aria-label="Loading" />
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? children : <Navigate to="/login" />;
}

function PublicOnly({ children }) {
  const { user, loading, isGuest } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (
    user &&
    !isGuest &&
    (location.pathname === "/login" || location.pathname === "/register")
  ) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicOnly><Auth mode="login" /></PublicOnly>} />
          <Route path="/register" element={<PublicOnly><Auth mode="register" /></PublicOnly>} />
          <Route
            element={
              <Protected>
                <Layout />
              </Protected>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/folders" element={<Folders />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/archive" element={<ArchiveTrash mode="archive" />} />
            <Route path="/trash" element={<ArchiveTrash mode="trash" />} />
            <Route path="/search" element={<Search />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
