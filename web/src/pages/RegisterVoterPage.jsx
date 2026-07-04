import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Button, Card, CardBody, CardHeader, Container, Input, Label } from "../ui.jsx";

export default function RegisterVoterPage() {
  const { user, registerVoter } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await registerVoter({ name, email, password });
      navigate("/voter", { replace: true });
    } catch (e2) {
      if (e2 instanceof ApiError) setError(e2.message);
      else setError("Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900">
      <Container className="flex min-h-screen items-center justify-center py-10">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <div className="text-3xl font-extrabold tracking-tight">Voter registration</div>
            <div className="mt-1 text-sm text-slate-400">
              Create a voter account to participate in published elections.
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="text-lg font-bold">Create account</div>
              <div className="mt-1 text-sm text-slate-400">
                After registering, you’ll be signed in automatically.
              </div>
            </CardHeader>
            <CardBody>
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Full name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Rohan Kumar" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g., rohan@example.com" />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 4 characters"
                  />
                </div>

                {error ? (
                  <div className="rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
                    {error}
                  </div>
                ) : null}

                <Button className="h-11 w-full" disabled={busy} type="submit">
                  {busy ? "Creating…" : "Register"}
                </Button>

                <div className="pt-1 text-sm text-slate-400">
                  Already have an account?{" "}
                  <Link to="/login" className="font-semibold text-blue-300 hover:text-blue-200">
                    Sign in
                  </Link>
                </div>
              </form>
            </CardBody>
          </Card>

          <div className="mt-6 text-xs text-slate-500">
            Local demo registration only (plain text passwords). Use hashing + real auth for production.
          </div>
        </div>
      </Container>
    </div>
  );
}

