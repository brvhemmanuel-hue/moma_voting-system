import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const [passkeys, candidates, positions] = await Promise.all([
    sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE used)::int AS used FROM passkeys`,
    sql`SELECT COUNT(*)::int AS count FROM candidates`,
    sql`SELECT COUNT(*)::int AS count FROM positions`,
  ]);

  const total = (passkeys[0] as { total: number }).total;
  const used = (passkeys[0] as { used: number }).used;

  return NextResponse.json({
    totalPasskeys: total,
    usedPasskeys: used,
    unusedPasskeys: total - used,
    totalCandidates: (candidates[0] as { count: number }).count,
    totalPositions: (positions[0] as { count: number }).count,
  });
}
