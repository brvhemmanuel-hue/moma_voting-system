import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Invalid pass key id." }, { status: 400 });
  }

  const rows = (await sql`DELETE FROM passkeys WHERE id = ${id} AND used = false RETURNING id`) as unknown[];
  if (rows.length === 0) {
    return NextResponse.json(
      { error: "Only unused pass keys can be deleted (this one is already used or doesn't exist)." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true });
}
