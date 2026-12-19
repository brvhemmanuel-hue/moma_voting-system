import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { buildFilter, cleanBatchLabel, generatePasskeys, parseStatus } from "@/lib/passkeys";
import { MAX_PASSKEYS_PER_BATCH, PASSKEY_LENGTHS } from "@/lib/config";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const params = request.nextUrl.searchParams;
  const status = parseStatus(params.get("status"));
  const batch = params.get("batch") || null;
  const q = params.get("q");
  const page = Math.max(1, Number(params.get("page")) || 1);

  const { where, params: filterParams } = buildFilter({ status, batch, q });

  const countRows = (await sql(`SELECT COUNT(*)::int AS count FROM passkeys ${where}`, filterParams)) as {
    count: number;
  }[];
  const total = countRows[0]?.count ?? 0;

  const limitIdx = filterParams.length + 1;
  const offsetIdx = filterParams.length + 2;
  const passkeys = await sql(
    `SELECT id, code, batch_label, used, used_at, created_at
     FROM passkeys ${where}
     ORDER BY id DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    [...filterParams, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  const summary = (await sql`
    SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE used)::int AS used FROM passkeys
  `) as { total: number; used: number }[];

  const batches = await sql`
    SELECT batch_label, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE used)::int AS used
    FROM passkeys
    GROUP BY batch_label
    ORDER BY MAX(created_at) DESC
  `;

  return NextResponse.json({
    passkeys,
    total,
    page,
    pageSize: PAGE_SIZE,
    summary: { total: summary[0].total, used: summary[0].used, unused: summary[0].total - summary[0].used },
    batches,
  });
}

/** Generate a batch of new pass keys. */
export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const body = await request.json().catch(() => null);
  const count = Number(body?.count);
  const digits = Number(body?.digits);
  const batchLabel = cleanBatchLabel(body?.batch_label);

  if (!Number.isInteger(count) || count < 1 || count > MAX_PASSKEYS_PER_BATCH) {
    return NextResponse.json(
      { error: `Enter a quantity between 1 and ${MAX_PASSKEYS_PER_BATCH}.` },
      { status: 400 }
    );
  }
  if (!(PASSKEY_LENGTHS as readonly number[]).includes(digits)) {
    return NextResponse.json({ error: "Invalid pass key length." }, { status: 400 });
  }

  const created = await generatePasskeys(count, digits, batchLabel);

  if (created.length < count) {
    return NextResponse.json(
      { error: `Only ${created.length} of ${count} pass keys could be generated. Try a longer pass key length.` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, created: created.length, batch_label: batchLabel }, { status: 201 });
}

/** Delete UNUSED pass keys (optionally limited to one batch). Used keys are never deleted here. */
export async function DELETE(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard instanceof NextResponse) return guard;

  const batch = request.nextUrl.searchParams.get("batch");

  const rows = batch
    ? ((await sql`DELETE FROM passkeys WHERE used = false AND batch_label = ${batch} RETURNING id`) as unknown[])
    : ((await sql`DELETE FROM passkeys WHERE used = false RETURNING id`) as unknown[]);

  return NextResponse.json({ ok: true, deleted: rows.length });
}
