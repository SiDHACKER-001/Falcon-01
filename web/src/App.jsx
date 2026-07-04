import React from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterVoterPage from "./pages/RegisterVoterPage.jsx";
import VoterHome from "./pages/VoterHome.jsx";
import ElectionPage from "./pages/ElectionPage.jsx";
import ResultsPage from "./pages/ResultsPage.jsx";
import AdminHome from "./pages/AdminHome.jsx";

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="p-6 text-slate-300">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return children;
}

function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role !== "ADMIN") return <Navigate to="/" replace />;
  return children;
}

function HomeRouter() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === "ADMIN" ? <Navigate to="/admin" replace /> : <Navigate to="/voter" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterVoterPage />} />

        <Route
          path="/"
          element={
            <RequireAuth>
              <HomeRouter />
            </RequireAuth>
          }
        />

        <Route
          path="/voter"
          element={
            <RequireAuth>
              <VoterHome />
            </RequireAuth>
          }
        />
        <Route
          path="/elections/:id"
          element={
            <RequireAuth>
              <ElectionPage />
            </RequireAuth>
          }
        />
        <Route
          path="/elections/:id/results"
          element={
            <RequireAuth>
              <ResultsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireAuth>
              <RequireAdmin>
                <AdminHome />
              </RequireAdmin>
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

