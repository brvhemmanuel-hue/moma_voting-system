import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { buildFilter, parseStatus } from "@/lib/passkeys";

export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const params = request.nextUrl.searchParams;
  const { where, params: filterParams } = buildFilter({
    status: parseStatus(params.get("status")),
    batch: params.get("batch") || null,
    q: params.get("q"),
  });

  const rows = (await sql(
    `SELECT code, batch_label, used, used_at FROM passkeys ${where} ORDER BY id ASC`,
    filterParams
  )) as { code: string; batch_label: string; used: boolean; used_at: string | Date | null }[];

  const lines = ["passkey,batch,status,used_at"];
  for (const r of rows) {
    lines.push(
      [
        csvCell(r.code),
        csvCell(r.batch_label),
        r.used ? "used" : "unused",
        r.used_at ? new Date(r.used_at).toISOString() : "",
      ].join(",")
    );
  }

  return new NextResponse(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="moma-passkeys.csv"',
      "Cache-Control": "no-store",
    },
  });
}
