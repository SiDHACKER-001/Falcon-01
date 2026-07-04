import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ChevronRight, PieChart, TicketCheck } from "lucide-react";
import AppShell from "../components/AppShell.jsx";
import { apiFetch } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Button, Card, CardBody, CardHeader, Divider } from "../ui.jsx";

function formatDt(dt) {
  const d = new Date(dt);
  return d.toLocaleString();
}

function statusTone(status) {
  if (status === "OPEN") return "green";
  if (status === "UPCOMING") return "amber";
  return "red";
}

export default function VoterHome() {
  const { token, user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const headline = useMemo(() => {
    const name = user?.name ? `, ${user.name}` : "";
    return `Your ballot${name}`;
  }, [user?.name]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const res = await apiFetch("/elections", { token });
        if (!cancelled) setItems(res);
      } catch (e) {
        if (!cancelled) setError("Failed to load elections");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-3xl font-extrabold tracking-tight">{headline}</div>
          <div className="mt-1 text-sm text-slate-400">
            Vote in open elections and view results after submission.
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone="slate">
            <span className="inline-flex items-center gap-2">
              <CalendarClock className="h-4 w-4" /> Live system clock: {new Date().toLocaleTimeString()}
            </span>
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TicketCheck className="h-5 w-5 text-blue-300" />
              <div className="text-lg font-bold">Elections</div>
            </div>
            <Badge tone="blue">{items.length} total</Badge>
          </div>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="text-sm text-slate-400">Loading elections…</div>
          ) : error ? (
            <div className="rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="text-sm text-slate-400">No published elections yet.</div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {items.map((e) => (
                <div key={e.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-base font-bold">{e.title}</div>
                      <Badge tone={statusTone(e.status)}>{e.status}</Badge>
                    </div>
                    {e.description ? (
                      <div className="mt-1 text-sm text-slate-400">{e.description}</div>
                    ) : null}
                    <div className="mt-2 text-xs text-slate-500">
                      Starts: {formatDt(e.startsAt)} · Ends: {formatDt(e.endsAt)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link to={`/elections/${e.id}`}>
                      <Button>
                        Open ballot <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to={`/elections/${e.id}/results`}>
                      <Button variant="ghost">
                        <PieChart className="h-4 w-4" /> Results
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Divider className="my-5" />
          <div className="text-xs text-slate-500">
            One vote per election is enforced at the database level.
          </div>
        </CardBody>
      </Card>
    </AppShell>
  );
}

