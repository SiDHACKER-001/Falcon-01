import React, { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Rocket, Trash2, Users } from "lucide-react";
import AppShell from "../components/AppShell.jsx";
import { ApiError, apiFetch } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Badge, Button, Card, CardBody, CardHeader, Divider, Input, Label } from "../ui.jsx";

function toIsoFromLocal(localValue) {
  // localValue from <input type="datetime-local"> like "2026-03-17T10:30"
  // Interpret as local time, convert to ISO string.
  const d = new Date(localValue);
  return d.toISOString();
}

function formatDt(dt) {
  const d = new Date(dt);
  return d.toLocaleString();
}

function initialDateRange() {
  const now = new Date();
  const start = new Date(now.getTime() + 1000 * 60 * 5);
  const end = new Date(now.getTime() + 1000 * 60 * 60 * 24);
  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return { startsAt: fmt(start), endsAt: fmt(end) };
}

export default function AdminHome() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("New Election");
  const [description, setDescription] = useState("Describe what this election is for.");
  const init = useMemo(() => initialDateRange(), []);
  const [startsAt, setStartsAt] = useState(init.startsAt);
  const [endsAt, setEndsAt] = useState(init.endsAt);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const res = await apiFetch("/admin/elections", { token });
    setItems(res);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const res = await apiFetch("/admin/elections", { token });
        if (!cancelled) setItems(res);
      } catch (e) {
        if (!cancelled) setError("Failed to load admin data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function createElection(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/admin/elections", {
        token,
        body: {
          title,
          description,
          startsAt: toIsoFromLocal(startsAt),
          endsAt: toIsoFromLocal(endsAt),
        },
      });
      await refresh();
    } catch (e2) {
      if (e2 instanceof ApiError) setError(e2.message);
      else setError("Failed to create election");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="mb-6">
        <div className="text-3xl font-extrabold tracking-tight">Admin console</div>
        <div className="mt-1 text-sm text-slate-400">
          Create elections, add candidates, and publish when ready.
        </div>
      </div>

      {error ? (
        <div className="mb-6 rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="text-lg font-bold">Create election</div>
                <Badge tone="blue" className="inline-flex items-center gap-2">
                  <Plus className="h-3.5 w-3.5" /> New
                </Badge>
              </div>
            </CardHeader>
            <CardBody>
              <form onSubmit={createElection} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Starts</Label>
                    <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Ends</Label>
                    <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
                  </div>
                </div>
                <Button className="h-11 w-full" disabled={busy} type="submit">
                  {busy ? "Creating…" : "Create election"}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-300" />
                  <div className="text-lg font-bold">Elections</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="slate">{items.length} total</Badge>
                  <Button variant="ghost" onClick={refresh}>
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              {loading ? (
                <div className="text-sm text-slate-400">Loading…</div>
              ) : items.length === 0 ? (
                <div className="text-sm text-slate-400">No elections yet.</div>
              ) : (
                <div className="space-y-4">
                  {items.map((e) => (
                    <ElectionAdminCard key={e.id} election={e} token={token} onChanged={refresh} />
                  ))}
                </div>
              )}

              <Divider className="my-5" />
              <div className="text-xs text-slate-500">
                Publishing makes the election visible to voters.
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function ElectionAdminCard({ election, token, onChanged }) {
  const [name, setName] = useState("");
  const [party, setParty] = useState("");
  const [manifesto, setManifesto] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const canModifyCandidates = useMemo(() => new Date() < new Date(election.startsAt), [election.startsAt]);
  const canDeleteElection = true;

  async function addCandidate() {
    if (!name.trim()) return;
    setBusy(true);
    setMsg("");
    try {
      if (!canModifyCandidates) {
        setMsg("Locked: election already started");
        return;
      }
      await apiFetch(`/admin/elections/${election.id}/candidates`, {
        token,
        body: { name: name.trim(), party: party.trim() || undefined, manifesto: manifesto.trim() || undefined },
      });
      setName("");
      setParty("");
      setManifesto("");
      setMsg("Candidate added");
      await onChanged();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Failed to add candidate");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    setBusy(true);
    setMsg("");
    try {
      await apiFetch(`/admin/elections/${election.id}/publish`, { token, method: "POST" });
      setMsg("Published");
      await onChanged();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Failed to publish");
    } finally {
      setBusy(false);
    }
  }

  async function removeElection() {
    const ok = window.confirm(
      `Delete election "${election.title}"?\n\nThis will also remove its candidates and votes (if any).`
    );
    if (!ok) return;
    setBusy(true);
    setMsg("");
    try {
      await apiFetch(`/admin/elections/${election.id}`, { token, method: "DELETE" });
      setMsg("Election deleted");
      await onChanged();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Failed to delete election");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800/60 bg-slate-950/25 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-base font-extrabold">{election.title}</div>
            {election.isPublished ? <Badge tone="green">PUBLISHED</Badge> : <Badge tone="amber">DRAFT</Badge>}
          </div>
          {election.description ? <div className="mt-1 text-sm text-slate-400">{election.description}</div> : null}
          <div className="mt-2 text-xs text-slate-500">
            Starts: {formatDt(election.startsAt)} · Ends: {formatDt(election.endsAt)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant={election.isPublished ? "ghost" : "primary"} disabled={busy || election.isPublished} onClick={publish}>
            <Rocket className="h-4 w-4" /> {election.isPublished ? "Published" : "Publish"}
          </Button>
          <Button
            variant="danger"
            disabled={busy || !canDeleteElection}
            onClick={removeElection}
            title="Delete election"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <Divider className="my-4" />

      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <div className="text-sm font-semibold text-slate-200">Candidates</div>
          <div className="mt-2 space-y-2">
            {election.candidates?.length ? (
              election.candidates.map((c) => (
                <CandidateRow
                  key={c.id}
                  candidate={c}
                  token={token}
                  onChanged={onChanged}
                  locked={!canModifyCandidates}
                />
              ))
            ) : (
              <div className="text-sm text-slate-400">No candidates yet.</div>
            )}
          </div>
        </div>

        <div>
          <div className="text-sm font-semibold text-slate-200">Add candidate</div>
          <div className="mt-2 space-y-2">
            <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input placeholder="Party (optional)" value={party} onChange={(e) => setParty(e.target.value)} />
            <Input placeholder="Manifesto (optional)" value={manifesto} onChange={(e) => setManifesto(e.target.value)} />
            <Button className="w-full" disabled={busy || !name.trim() || !canModifyCandidates} onClick={addCandidate}>
              Add candidate
            </Button>
            {!canModifyCandidates ? (
              <div className="text-xs text-slate-400">Locked: election already started.</div>
            ) : msg ? (
              <div className="text-xs text-slate-400">{msg}</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function CandidateRow({ candidate, token, onChanged, locked }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [name, setName] = useState(candidate.name || "");
  const [party, setParty] = useState(candidate.party || "");
  const [manifesto, setManifesto] = useState(candidate.manifesto || "");

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      await apiFetch(`/admin/candidates/${candidate.id}`, {
        token,
        method: "PATCH",
        body: { name: name.trim(), party: party.trim(), manifesto: manifesto.trim() },
      });
      setEditing(false);
      setMsg("Saved");
      await onChanged();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = window.confirm(`Delete candidate "${candidate.name}"?`);
    if (!ok) return;
    setBusy(true);
    setMsg("");
    try {
      await apiFetch(`/admin/candidates/${candidate.id}`, { token, method: "DELETE" });
      setMsg("Deleted");
      await onChanged();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Failed to delete");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 px-3 py-2">
      {!editing ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-semibold">{candidate.name}</div>
            <div className="text-xs text-slate-500">{candidate.party || "—"}</div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              disabled={busy || locked}
              onClick={() => {
                setEditing(true);
                setMsg("");
              }}
            >
              <Pencil className="h-4 w-4" /> Edit
            </Button>
            <Button variant="danger" disabled={busy || locked} onClick={remove}>
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Party (optional)" value={party} onChange={(e) => setParty(e.target.value)} />
          <Input
            placeholder="Manifesto (optional)"
            value={manifesto}
            onChange={(e) => setManifesto(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy || locked || !name.trim()} onClick={save}>
              Save
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setName(candidate.name || "");
                setParty(candidate.party || "");
                setManifesto(candidate.manifesto || "");
                setMsg("");
              }}
            >
              Cancel
            </Button>
            {locked ? <div className="text-xs text-slate-400">Locked</div> : null}
          </div>
        </div>
      )}

      {msg ? <div className="mt-2 text-xs text-slate-400">{msg}</div> : null}
    </div>
  );
}

