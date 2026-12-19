import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function POST() {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  await sql`DELETE FROM votes`;
  await sql`UPDATE passkeys SET used = false, used_at = NULL`;

  return NextResponse.json({ ok: true, message: "All votes cleared and every pass key can be used again." });
}
