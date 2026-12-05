// Runs during the Vercel build (see package.json "build").
// Creates the tables in the Neon Postgres database and seeds the sample
// doctors / lab tests / medicines ONCE, on a fresh database only.
// The seed script is idempotent, so redeploys never wipe clinic data.
// DATABASE_URL / DATABASE_URL_UNPOOLED come from the Neon integration in
// Vercel env vars - they are never written to a file or committed.
// Locally: skipped unless DATABASE_URL is a postgres:// URL.
import { execSync } from "node:child_process";

const pooled = process.env.DATABASE_URL || "";
if (!pooled.startsWith("postgres://") && !pooled.startsWith("postgresql://")) {
  console.log(
    "vercel-db-setup: no Postgres DATABASE_URL set, skipping db push + seed."
  );
  process.exit(0);
}

// Use the unpooled (direct) connection for DDL - Neon PgBouncer in
// transaction mode can reject schema changes on the pooled URL.
const pushUrl =
  process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || pooled;

console.log("vercel-db-setup: running prisma db push...");
execSync("npx prisma db push --accept-data-loss", {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: pushUrl },
});

console.log("vercel-db-setup: running seed (idempotent)...");
execSync("npx tsx prisma/seed.ts", {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: pooled },
});

console.log("vercel-db-setup: done.");
