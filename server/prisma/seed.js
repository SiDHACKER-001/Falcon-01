import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.vote.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.election.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      email: "admin@demo.com",
      name: "Admin",
      password: "Admin@123",
      role: "ADMIN",
    },
  });

  const voter1 = await prisma.user.create({
    data: {
      email: "voter1@demo.com",
      name: "Voter One",
      password: "Voter@123",
      role: "VOTER",
    },
  });

  const now = new Date();
  // Published election: currently open (started 1h ago, ends in 24h)
  const startsAt = new Date(now.getTime() - 1000 * 60 * 60);
  const endsAt = new Date(now.getTime() + 1000 * 60 * 60 * 24);

  // Draft election: set in the future so admin can edit/delete candidates
  const draftStartsAt = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2);
  const draftEndsAt = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 3);

  const election = await prisma.election.create({
    data: {
      title: "Student Council President",
      description: "Vote for the next student council president.",
      startsAt,
      endsAt,
      isPublished: true,
      candidates: {
        create: [
          {
            name: "Aarav Singh",
            party: "Progress Alliance",
            manifesto: "Improve campus facilities and transparency.",
          },
          {
            name: "Meera Nair",
            party: "Student First",
            manifesto: "Better clubs funding and academic support.",
          },
          {
            name: "Kabir Sharma",
            party: "Green Campus",
            manifesto: "Sustainability initiatives across campus.",
          },
        ],
      },
    },
  });

  // Give the admin a second draft election
  await prisma.election.create({
    data: {
      title: "Class Representative (Draft)",
      description: "Draft election example (not published).",
      startsAt: draftStartsAt,
      endsAt: draftEndsAt,
      isPublished: false,
      candidates: {
        create: [{ name: "Candidate A" }, { name: "Candidate B" }],
      },
    },
  });

  console.log("Seeded:", {
    admin: admin.email,
    voter1: voter1.email,
    publishedElection: election.title,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

