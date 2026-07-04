import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, ChevronLeft, Lock, ShieldAlert, Vote } from "lucide-react";
import AppShell from "../components/AppShell.jsx";
import { ApiError, apiFetch } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Button, Card, CardBody, CardHeader, Divider } from "../ui.jsx";

function formatDt(dt) {
  const d = new Date(dt);
  return d.toLocaleString();
}

function computeStatus(election) {
  const now = new Date();
  const startsAt = new Date(election.startsAt);
  const endsAt = new Date(election.endsAt);
  if (now < startsAt) return "UPCOMING";
  if (now > endsAt) return "CLOSED";
  return "OPEN";
}

export default function ElectionPage() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const nav = useNavigate();

  const [election, setElection] = useState(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const res = await apiFetch(`/elections/${id}`, { token });
        if (!cancelled) {
          setElection(res);
          setSelected(res.votedCandidateId || "");
        }
      } catch (e) {
        if (!cancelled) setError("Could not load election");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  const status = useMemo(() => (election ? computeStatus(election) : "—"), [election]);
  const canVote = useMemo(() => {
    if (!election) return false;
    if (user?.role !== "VOTER") return false;
    if (election.hasVoted) return false;
    return status === "OPEN";
  }, [election, status, user?.role]);

  async function castVote() {
    setError("");
    if (!selected) {
      setError("Select a candidate first");
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/elections/${id}/vote`, { token, body: { candidateId: selected } });
      const refreshed = await apiFetch(`/elections/${id}`, { token });
      setElection(refreshed);
      setSelected(refreshed.votedCandidateId || selected);
    } catch (e) {
      if (e instanceof ApiError) setError(e.message);
      else setError("Vote failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => nav(-1)}>
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        {id ? (
          <Link to={`/elections/${id}/results`}>
            <Button variant="ghost">View results</Button>
          </Link>
        ) : null}
      </div>

      {loading ? (
        <div className="text-sm text-slate-400">Loading ballot…</div>
      ) : error ? (
        <div className="rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
          {error}
        </div>
      ) : !election ? (
        <div className="text-sm text-slate-400">Election not found.</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xl font-extrabold tracking-tight">{election.title}</div>
                    {election.description ? (
                      <div className="mt-1 text-sm text-slate-400">{election.description}</div>
                    ) : null}
                  </div>
                  <Badge
                    tone={status === "OPEN" ? "green" : status === "UPCOMING" ? "amber" : "red"}
                  >
                    {status}
                  </Badge>
                </div>
                <div className="mt-3 text-xs text-slate-500">
                  Starts: {formatDt(election.startsAt)} · Ends: {formatDt(election.endsAt)}
                </div>
              </CardHeader>
              <CardBody>
                <div className="space-y-3">
                  {election.candidates.map((c) => {
                    const checked = selected === c.id;
                    const disabled = election.hasVoted || user?.role !== "VOTER" || status !== "OPEN";
                    return (
                      <label
                        key={c.id}
                        className={[
                          "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition",
                          checked ? "border-blue-500/40 bg-blue-950/20" : "border-slate-800/70 bg-slate-950/20 hover:bg-slate-900/40",
                          disabled ? "cursor-not-allowed opacity-75" : "",
                        ].join(" ")}
                      >
                        <input
                          type="radio"
                          name="candidate"
                          className="mt-1 h-4 w-4 accent-blue-500"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => setSelected(c.id)}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="font-bold">{c.name}</div>
                            {c.party ? <Badge tone="slate">{c.party}</Badge> : null}
                          </div>
                          {c.manifesto ? (
                            <div className="mt-1 text-sm text-slate-400">{c.manifesto}</div>
                          ) : null}
                        </div>
                        {election.hasVoted && election.votedCandidateId === c.id ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" />
                        ) : null}
                      </label>
                    );
                  })}
                </div>

                <Divider className="my-5" />

                {user?.role !== "VOTER" ? (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-900/40 bg-amber-950/20 p-3 text-sm text-amber-200">
                    <ShieldAlert className="h-5 w-5" />
                    Admin accounts cannot cast votes. Switch to a voter demo account to test voting.
                  </div>
                ) : election.hasVoted ? (
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-3 text-sm text-emerald-200">
                    <CheckCircle2 className="h-5 w-5" />
                    Your vote has been recorded. You can view the results any time.
                  </div>
                ) : status !== "OPEN" ? (
                  <div className="flex items-start gap-3 rounded-xl border border-slate-800/60 bg-slate-950/30 p-3 text-sm text-slate-300">
                    <Lock className="h-5 w-5" />
                    Voting is only available while the election is open.
                  </div>
                ) : (
                  <Button disabled={!canVote || busy} onClick={castVote} className="h-11 w-full">
                    <Vote className="h-4 w-4" /> {busy ? "Submitting vote…" : "Submit vote"}
                  </Button>
                )}

                {error ? (
                  <div className="mt-3 rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
                    {error}
                  </div>
                ) : null}
              </CardBody>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="text-lg font-bold">Rules</div>
              </CardHeader>
              <CardBody className="space-y-3 text-sm text-slate-300">
                <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                  One vote per voter per election.
                </div>
                <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                  Your selection is final once submitted (enforced by the database unique constraint).
                </div>
                <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                  Election must be in <span className="font-semibold">OPEN</span> status.
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div className="text-lg font-bold">Quick actions</div>
              </CardHeader>
              <CardBody className="space-y-2">
                <Link to="/voter">
                  <Button variant="ghost" className="w-full">
                    Back to elections
                  </Button>
                </Link>
                <Link to={`/elections/${id}/results`}>
                  <Button variant="ghost" className="w-full">
                    View results
                  </Button>
                </Link>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

