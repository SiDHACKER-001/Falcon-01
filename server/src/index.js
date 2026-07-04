import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();
const app = express();

app.use(express.json());

const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.warn(
    "Missing DATABASE_URL. Create server/.env from .env.example before running migrations."
  );
}

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: false,
  })
);

// -------------------------
// Simple in-memory auth
// -------------------------
// For local dev/demo only. Replace with JWT or persisted sessions for production.
const sessions = new Map(); // token -> { userId, role }

function makeToken() {
  return (
    "tok_" +
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2)
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  const session = sessions.get(token);
  if (!session) return res.status(401).json({ error: "Invalid token" });
  req.auth = { token, ...session };
  next();
}

function requireAdmin(req, res, next) {
  if (req.auth?.role !== "ADMIN") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}

// -------------------------
// Health
// -------------------------
app.get("/health", (_req, res) => res.json({ ok: true }));

// -------------------------
// Auth
// -------------------------
app.post("/auth/login", async (req, res) => {
  const body = z
    .object({
      email: z.string().email(),
      password: z.string().min(1),
    })
    .safeParse(req.body);

  if (!body.success) return res.status(400).json({ error: "Invalid payload" });

  const user = await prisma.user.findUnique({ where: { email: body.data.email } });
  if (!user || user.password !== body.data.password) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = makeToken();
  sessions.set(token, { userId: user.id, role: user.role });

  return res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

app.post("/auth/register", async (req, res) => {
  const body = z
    .object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(4),
    })
    .safeParse(req.body);

  if (!body.success) return res.status(400).json({ error: "Invalid payload" });

  const existing = await prisma.user.findUnique({ where: { email: body.data.email } });
  if (existing) return res.status(409).json({ error: "Email already registered" });

  const user = await prisma.user.create({
    data: {
      name: body.data.name,
      email: body.data.email,
      password: body.data.password,
      role: "VOTER",
    },
  });

  const token = makeToken();
  sessions.set(token, { userId: user.id, role: user.role });

  return res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

app.post("/auth/logout", requireAuth, async (req, res) => {
  sessions.delete(req.auth.token);
  res.json({ ok: true });
});

app.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
  if (!user) return res.status(401).json({ error: "User not found" });
  res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
});

// -------------------------
// Voter: elections + vote + results
// -------------------------
app.get("/elections", requireAuth, async (req, res) => {
  const now = new Date();
  const elections = await prisma.election.findMany({
    where: { isPublished: true },
    orderBy: { startsAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      startsAt: true,
      endsAt: true,
      isPublished: true,
    },
  });

  res.json(
    elections.map((e) => ({
      ...e,
      status:
        now < e.startsAt ? "UPCOMING" : now > e.endsAt ? "CLOSED" : "OPEN",
    }))
  );
});

app.get("/elections/:id", requireAuth, async (req, res) => {
  const election = await prisma.election.findUnique({
    where: { id: req.params.id },
    include: { candidates: { orderBy: { name: "asc" } } },
  });
  if (!election || (!election.isPublished && req.auth.role !== "ADMIN")) {
    return res.status(404).json({ error: "Election not found" });
  }

  const existingVote = await prisma.vote.findUnique({
    where: { electionId_voterId: { electionId: election.id, voterId: req.auth.userId } },
  });

  res.json({
    id: election.id,
    title: election.title,
    description: election.description,
    startsAt: election.startsAt,
    endsAt: election.endsAt,
    isPublished: election.isPublished,
    candidates: election.candidates.map((c) => ({
      id: c.id,
      name: c.name,
      party: c.party,
      manifesto: c.manifesto,
    })),
    hasVoted: Boolean(existingVote),
    votedCandidateId: existingVote?.candidateId ?? null,
  });
});

app.post("/elections/:id/vote", requireAuth, async (req, res) => {
  if (req.auth.role !== "VOTER") {
    return res.status(403).json({ error: "Voters only" });
  }

  const payload = z
    .object({ candidateId: z.string().min(1) })
    .safeParse(req.body);
  if (!payload.success) return res.status(400).json({ error: "Invalid payload" });

  const election = await prisma.election.findUnique({
    where: { id: req.params.id },
    include: { candidates: true },
  });
  if (!election || !election.isPublished) {
    return res.status(404).json({ error: "Election not found" });
  }

  const now = new Date();
  if (now < election.startsAt) return res.status(400).json({ error: "Election not started" });
  if (now > election.endsAt) return res.status(400).json({ error: "Election is closed" });

  const candidateOk = election.candidates.some((c) => c.id === payload.data.candidateId);
  if (!candidateOk) return res.status(400).json({ error: "Candidate not in this election" });

  try {
    const vote = await prisma.vote.create({
      data: {
        electionId: election.id,
        candidateId: payload.data.candidateId,
        voterId: req.auth.userId,
      },
    });
    return res.json({ ok: true, voteId: vote.id });
  } catch (e) {
    return res.status(409).json({ error: "You have already voted in this election" });
  }
});

app.get("/elections/:id/results", requireAuth, async (req, res) => {
  const election = await prisma.election.findUnique({
    where: { id: req.params.id },
    include: { candidates: { orderBy: { name: "asc" } } },
  });
  if (!election || (!election.isPublished && req.auth.role !== "ADMIN")) {
    return res.status(404).json({ error: "Election not found" });
  }

  const counts = await prisma.vote.groupBy({
    by: ["candidateId"],
    where: { electionId: election.id },
    _count: { _all: true },
  });
  const countMap = new Map(counts.map((c) => [c.candidateId, c._count._all]));

  const totalVotes = counts.reduce((acc, c) => acc + c._count._all, 0);

  res.json({
    election: {
      id: election.id,
      title: election.title,
      startsAt: election.startsAt,
      endsAt: election.endsAt,
      isPublished: election.isPublished,
    },
    totalVotes,
    candidates: election.candidates.map((c) => ({
      id: c.id,
      name: c.name,
      party: c.party,
      votes: countMap.get(c.id) ?? 0,
    })),
  });
});

// -------------------------
// Admin: manage elections/candidates
// -------------------------
app.get("/admin/elections", requireAuth, requireAdmin, async (_req, res) => {
  const elections = await prisma.election.findMany({
    orderBy: { createdAt: "desc" },
    include: { candidates: { orderBy: { name: "asc" } } },
  });
  res.json(elections);
});

app.post("/admin/elections", requireAuth, requireAdmin, async (req, res) => {
  const body = z
    .object({
      title: z.string().min(3),
      description: z.string().optional(),
      startsAt: z.string().datetime(),
      endsAt: z.string().datetime(),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid payload" });

  const election = await prisma.election.create({
    data: {
      title: body.data.title,
      description: body.data.description,
      startsAt: new Date(body.data.startsAt),
      endsAt: new Date(body.data.endsAt),
      isPublished: false,
    },
  });
  res.json(election);
});

app.post("/admin/elections/:id/publish", requireAuth, requireAdmin, async (req, res) => {
  const election = await prisma.election.findUnique({ where: { id: req.params.id } });
  if (!election) return res.status(404).json({ error: "Election not found" });

  const updated = await prisma.election.update({
    where: { id: election.id },
    data: { isPublished: true },
  });
  res.json(updated);
});

app.delete("/admin/elections/:id", requireAuth, requireAdmin, async (req, res) => {
  const election = await prisma.election.findUnique({ where: { id: req.params.id } });
  if (!election) return res.status(404).json({ error: "Election not found" });

  await prisma.election.delete({ where: { id: election.id } });
  res.json({ ok: true });
});

app.post(
  "/admin/elections/:id/candidates",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    const body = z
      .object({
        name: z.string().min(2),
        party: z.string().optional(),
        manifesto: z.string().optional(),
      })
      .safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Invalid payload" });

    const election = await prisma.election.findUnique({ where: { id: req.params.id } });
    if (!election) return res.status(404).json({ error: "Election not found" });

    const candidate = await prisma.candidate.create({
      data: {
        electionId: election.id,
        name: body.data.name,
        party: body.data.party,
        manifesto: body.data.manifesto,
      },
    });
    res.json(candidate);
  }
);

app.patch("/admin/candidates/:id", requireAuth, requireAdmin, async (req, res) => {
  const payload = z
    .object({
      name: z.string().min(2).optional(),
      party: z.string().optional().nullable(),
      manifesto: z.string().optional().nullable(),
    })
    .refine((v) => v.name !== undefined || v.party !== undefined || v.manifesto !== undefined, {
      message: "No fields to update",
    })
    .safeParse(req.body);

  if (!payload.success) return res.status(400).json({ error: "Invalid payload" });

  const candidate = await prisma.candidate.findUnique({
    where: { id: req.params.id },
    include: { election: true },
  });
  if (!candidate) return res.status(404).json({ error: "Candidate not found" });

  const now = new Date();
  if (now >= candidate.election.startsAt) {
    return res
      .status(403)
      .json({ error: "Cannot modify candidates after the election starts" });
  }

  const updated = await prisma.candidate.update({
    where: { id: candidate.id },
    data: {
      ...(payload.data.name !== undefined ? { name: payload.data.name } : {}),
      ...(payload.data.party !== undefined
        ? { party: payload.data.party || null }
        : {}),
      ...(payload.data.manifesto !== undefined
        ? { manifesto: payload.data.manifesto || null }
        : {}),
    },
  });

  res.json(updated);
});

app.delete("/admin/candidates/:id", requireAuth, requireAdmin, async (req, res) => {
  const candidate = await prisma.candidate.findUnique({
    where: { id: req.params.id },
    include: { election: true },
  });
  if (!candidate) return res.status(404).json({ error: "Candidate not found" });

  const now = new Date();
  if (now >= candidate.election.startsAt) {
    return res
      .status(403)
      .json({ error: "Cannot modify candidates after the election starts" });
  }

  await prisma.candidate.delete({ where: { id: candidate.id } });
  res.json({ ok: true });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  console.log(`CORS origin: ${CLIENT_ORIGIN}`);
});

