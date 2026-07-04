import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { ApiError } from "../api.js";
import { Button, Card, CardBody, CardHeader, Container, Input, Label } from "../ui.jsx";

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("admin@demo.com");
  const [password, setPassword] = useState("Admin@123");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const demo = useMemo(
    () => ({
      admin: { email: "admin@demo.com", password: "Admin@123" },
      voter: { email: "voter1@demo.com", password: "Voter@123" },
    }),
    []
  );

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (e2) {
      if (e2 instanceof ApiError) setError(e2.message);
      else setError("Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900">
      <Container className="flex min-h-screen items-center justify-center py-10">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <div className="text-3xl font-extrabold tracking-tight">Welcome back</div>
            <div className="mt-1 text-sm text-slate-400">
              Sign in to manage elections or cast your vote.
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="text-lg font-bold">Sign in</div>
              <div className="mt-1 text-sm text-slate-400">
                Use the demo accounts or enter your own.
              </div>
            </CardHeader>
            <CardBody>
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {error ? (
                  <div className="rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
                    {error}
                  </div>
                ) : null}

                <Button className="h-11 w-full" disabled={busy} type="submit">
                  {busy ? "Signing in…" : "Sign in"}
                </Button>

                <Link to="/register" className="block">
                  <Button type="button" variant="ghost" className="h-11 w-full">
                    Create voter account
                  </Button>
                </Link>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setEmail(demo.admin.email);
                      setPassword(demo.admin.password);
                    }}
                  >
                    Use Admin demo
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setEmail(demo.voter.email);
                      setPassword(demo.voter.password);
                    }}
                  >
                    Use Voter demo
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <div className="mt-6 text-xs text-slate-500">
            Local demo authentication only (plain text passwords). Swap to real auth for production.
          </div>
        </div>
      </Container>
    </div>
  );
}

