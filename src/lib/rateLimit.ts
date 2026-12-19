import type { NextRequest } from "next/server";
import { sql } from "./db";

/** Best-effort client IP (Vercel sets x-forwarded-for). */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return (request.headers.get("x-real-ip") ?? "unknown").slice(0, 64);
}

export async function isRateLimited(
  scope: "voter" | "admin",
  ip: string,
  maxFailures: number,
  windowMinutes: number
): Promise<boolean> {
  const rows = (await sql`
    SELECT COUNT(*)::int AS count
    FROM login_attempts
    WHERE scope = ${scope}
      AND ip = ${ip}
      AND attempted_at > now() - (${windowMinutes}::int * interval '1 minute')
  `) as { count: number }[];
  return (rows[0]?.count ?? 0) >= maxFailures;
}

export async function recordFailure(scope: "voter" | "admin", ip: string) {
  await sql`INSERT INTO login_attempts (scope, ip) VALUES (${scope}, ${ip})`;
  // Housekeeping: drop entries older than a day (cheap, indexed).
  await sql`DELETE FROM login_attempts WHERE attempted_at < now() - interval '1 day'`;
}

export async function clearFailures(scope: "voter" | "admin", ip: string) {
  await sql`DELETE FROM login_attempts WHERE scope = ${scope} AND ip = ${ip}`;
}
