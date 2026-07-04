import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Trophy } from "lucide-react";
import AppShell from "../components/AppShell.jsx";
import { apiFetch } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Button, Card, CardBody, CardHeader, Divider } from "../ui.jsx";

function formatDt(dt) {
  const d = new Date(dt);
  return d.toLocaleString();
}

export default function ResultsPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const nav = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const res = await apiFetch(`/elections/${id}/results`, { token });
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError("Failed to load results");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  const sorted = useMemo(() => {
    const c = data?.candidates || [];
    return [...c].sort((a, b) => b.votes - a.votes);
  }, [data?.candidates]);

  const maxVotes = useMemo(() => {
    if (!sorted.length) return 0;
    return Math.max(...sorted.map((c) => c.votes));
  }, [sorted]);

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => nav(-1)}>
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        <Link to={`/elections/${id}`}>
          <Button variant="ghost">Back to ballot</Button>
        </Link>
      </div>

      {loading ? (
        <div className="text-sm text-slate-400">Loading results…</div>
      ) : error ? (
        <div className="rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
          {error}
        </div>
      ) : !data ? (
        <div className="text-sm text-slate-400">No data.</div>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xl font-extrabold tracking-tight">{data.election.title}</div>
                <div className="mt-1 text-xs text-slate-500">
                  Starts: {formatDt(data.election.startsAt)} · Ends: {formatDt(data.election.endsAt)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="blue">{data.totalVotes} votes</Badge>
                {sorted[0] ? (
                  <Badge tone="green" className="inline-flex items-center gap-2">
                    <Trophy className="h-3.5 w-3.5" /> Leading: {sorted[0].name}
                  </Badge>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardBody>
            {sorted.length === 0 ? (
              <div className="text-sm text-slate-400">No candidates.</div>
            ) : (
              <div className="space-y-3">
                {sorted.map((c) => {
                  const pct = data.totalVotes ? Math.round((c.votes / data.totalVotes) * 100) : 0;
                  const width = maxVotes ? Math.round((c.votes / maxVotes) * 100) : 0;
                  return (
                    <div key={c.id} className="rounded-2xl border border-slate-800/60 bg-slate-950/25 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="font-bold">{c.name}</div>
                            {c.party ? <Badge>{c.party}</Badge> : null}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-slate-200">
                          {c.votes} votes · {pct}%
                        </div>
                      </div>
                      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/60">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <Divider className="my-5" />
            <div className="text-xs text-slate-500">
              Tip: refresh this page to see live updates while votes come in.
            </div>
          </CardBody>
        </Card>
      )}
    </AppShell>
  );
}

