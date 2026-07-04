import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ShieldCheck, Vote } from "lucide-react";
import { useAuth } from "../auth.jsx";
import { Badge, Button, Container } from "../ui.jsx";

function NavItem({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          "rounded-xl px-3 py-2 text-sm font-semibold transition",
          isActive ? "bg-slate-800/70 text-white" : "text-slate-300 hover:bg-slate-800/40",
        ].join(" ")
      }
    >
      {children}
    </NavLink>
  );
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-800/60 bg-slate-950/70 backdrop-blur">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 ring-1 ring-blue-500/30">
              <Vote className="h-5 w-5 text-blue-300" />
            </span>
            <span>Election Voting</span>
          </Link>

          <div className="flex items-center gap-2">
            {user?.role === "ADMIN" ? (
              <NavItem to="/admin">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" /> Admin
                </span>
              </NavItem>
            ) : (
              <NavItem to="/voter">Voter</NavItem>
            )}

            <div className="ml-2 hidden items-center gap-2 sm:flex">
              <Badge tone={user?.role === "ADMIN" ? "blue" : "green"}>
                {user?.role || "—"}
              </Badge>
              <div className="text-sm text-slate-300">{user?.name}</div>
            </div>

            <Button
              variant="ghost"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
            >
              Logout
            </Button>
          </div>
        </Container>
      </header>

      <main className="py-8">
        <Container>{children}</Container>
      </main>
    </div>
  );
}

