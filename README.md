# RDBMS Election Voting Database System (Web)

Modern web UI + API backed by a relational database.

## Tech

- Web UI: React + Vite + Tailwind
- API: Node.js + Express
- DB/ORM: Prisma (SQLite by default; switchable to Postgres/MySQL)

## Quick start

Install dependencies (in both apps):

```bash
cd server && npm install
cd ../web && npm install
```

Set up database + seed sample data:

```bash
cd server
npx prisma migrate dev
npx prisma db seed
```

Run API:

```bash
cd server
npm run dev
```

Run Web UI (new terminal):

```bash
cd web
npm run dev
```

Then open the Web UI URL shown in the terminal (usually `http://localhost:5173`).

## Demo accounts (seeded)

- Admin: `admin@demo.com` / `Admin@123`
- Voter: `voter1@demo.com` / `Voter@123`

## Pages (for screenshots)

- Home / Login: `http://localhost:5173/login`
- Voter Registration: `http://localhost:5173/register`
- Candidate Registration (Admin): `http://localhost:5173/admin` (section “Add candidate”)
- Voting Page (Ballot): `http://localhost:5173/elections/<electionId>`
- Election Results: `http://localhost:5173/elections/<electionId>/results`

## Notes

- This starter stores auth sessions in-memory for simplicity (good for local dev). For production, switch to JWT or persistent sessions.
- Votes are enforced as **one vote per voter per election** at the database level.

