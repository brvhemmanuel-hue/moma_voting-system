import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

/** Removes EVERY pass key (used and unused). Cast votes are kept. */
export async function POST() {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const rows = (await sql`DELETE FROM passkeys RETURNING id`) as unknown[];
  return NextResponse.json({ ok: true, deleted: rows.length });
}
