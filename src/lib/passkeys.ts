import { randomInt } from "crypto";
import { sql } from "./db";
import { DEFAULT_BATCH_LABEL } from "./config";

export type PasskeyStatus = "all" | "unused" | "used";

export function parseStatus(value: string | null | undefined): PasskeyStatus {
  return value === "used" || value === "unused" ? value : "all";
}

/** Digits only, e.g. "1234 5678" -> "12345678". */
export function normalizePasskey(input: string): string {
  return input.replace(/\D/g, "");
}

export function isValidPasskeyFormat(code: string): boolean {
  return /^[1-9]\d{5,9}$/.test(code);
}

export function cleanBatchLabel(input: unknown): string {
  const label = typeof input === "string" ? input.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  return label || DEFAULT_BATCH_LABEL;
}

/** Cryptographically secure random number with exactly `digits` digits (no leading zero). */
export function randomPasskey(digits: number): string {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(randomInt(min, max));
}

/**
 * Builds a parameterised WHERE clause. Only placeholders ($1, $2…) are ever
 * interpolated into SQL text — user input always travels as parameters.
 */
export function buildFilter(opts: { status: PasskeyStatus; batch?: string | null; q?: string | null }) {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.status === "used") clauses.push("used = true");
  if (opts.status === "unused") clauses.push("used = false");

  if (opts.batch) {
    params.push(opts.batch);
    clauses.push(`batch_label = $${params.length}`);
  }

  const digits = (opts.q ?? "").replace(/\D/g, "");
  if (digits) {
    params.push(`%${digits}%`);
    clauses.push(`code LIKE $${params.length}`);
  }

  return { where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

/**
 * Generates `count` unique pass keys and inserts them. Collisions with
 * existing keys are retried automatically. Returns the inserted codes.
 */
export async function generatePasskeys(count: number, digits: number, batchLabel: string): Promise<string[]> {
  const inserted: string[] = [];

  for (let attempt = 0; attempt < 12 && inserted.length < count; attempt++) {
    const need = count - inserted.length;
    const candidates = new Set<string>();
    while (candidates.size < need) candidates.add(randomPasskey(digits));

    const rows = (await sql`
      INSERT INTO passkeys (code, batch_label)
      SELECT c, ${batchLabel}::text
      FROM unnest(${Array.from(candidates)}::text[]) AS c
      ON CONFLICT (code) DO NOTHING
      RETURNING code
    `) as { code: string }[];

    for (const row of rows) inserted.push(row.code);
  }

  return inserted;
}
