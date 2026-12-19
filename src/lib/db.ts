import { neon } from "@neondatabase/serverless";

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon Postgres connection string to your environment variables."
    );
  }
  return url;
}

// Tagged-template SQL client (HTTP driver — ideal for Vercel serverless
// functions, no persistent connections to manage).
//
// IMPORTANT: `cache: "no-store"` stops Next.js from caching the driver's
// underlying fetch() calls. Without it, an identical query (e.g. a COUNT or a
// results tally) can be answered from Next's data cache instead of the
// database, which shows stale numbers.
export const sql = neon(getDatabaseUrl(), {
  fetchOptions: { cache: "no-store" },
});
