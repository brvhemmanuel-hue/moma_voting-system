import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireStudent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireStudent();
  if (guard instanceof NextResponse) return guard;

  const rows = (await sql`SELECT used FROM passkeys WHERE id = ${guard.passkeyId}`) as { used: boolean }[];

  return NextResponse.json({ hasVoted: rows[0]?.used ?? false, valid: rows.length > 0 });
}
