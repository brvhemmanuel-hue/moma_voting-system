import Link from "next/link";
import Image from "next/image";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { sql } from "@/lib/db";
import { buildFilter, parseStatus } from "@/lib/passkeys";
import { PrintButton } from "@/components/PrintButton";
import { SCHOOL_LOGO_PATH, SCHOOL_NAME } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Print Pass Key Slips" };

type SearchParams = { status?: string; batch?: string; q?: string };

export default async function PrintPasskeysPage({ searchParams }: { searchParams: SearchParams }) {
  const status = parseStatus(searchParams.status ?? "unused");
  const batch = searchParams.batch || null;
  const { where, params } = buildFilter({ status, batch, q: searchParams.q });

  const rows = (await sql(
    `SELECT id, code, batch_label FROM passkeys ${where} ORDER BY id ASC LIMIT 2000`,
    params
  )) as { id: number; code: string; batch_label: string }[];

  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const voteUrl = host ? `${host}/student/login` : "/student/login";

  return (
    <div>
      <div className="no-print mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/admin/passkeys" className="mb-1 inline-flex items-center gap-1.5 text-sm font-semibold text-moma-blue hover:underline">
            <ArrowLeft size={14} />
            Back to Pass Keys
          </Link>
          <h2 className="font-heading text-2xl font-extrabold text-moma-blue">Print Pass Key Slips</h2>
          <p className="text-sm text-slate-500">
            {rows.length} slip{rows.length === 1 ? "" : "s"} · {status === "all" ? "all statuses" : `${status} keys`}
            {batch ? ` · batch “${batch}”` : ""}. Print, then cut along the dotted lines.
          </p>
        </div>
        {rows.length > 0 && <PrintButton label="Print Slips" />}
      </div>

      {rows.length === 0 ? (
        <div className="card p-10 text-center text-slate-500">No pass keys match this selection.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-0">
          {rows.map((r) => (
            <div
              key={r.id}
              className="break-inside-avoid rounded-lg border-2 border-dashed border-slate-400 bg-white p-4 text-center print:rounded-none print:px-3 print:py-2"
            >
              <div className="mb-2 flex items-center justify-center gap-2">
                <Image src={SCHOOL_LOGO_PATH} alt="" width={34} height={34} className="rounded-full" />
                <span className="font-heading text-[11px] font-extrabold uppercase leading-tight text-moma-blue">
                  {SCHOOL_NAME}
                </span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Student Election · Voting Pass Key</p>
              <p className="my-2 font-heading text-3xl font-extrabold tracking-[0.22em] text-moma-navy">{r.code}</p>
              <p className="text-[11px] text-slate-600">
                Go to <span className="font-bold">{voteUrl}</span> and enter this number to vote.
              </p>
              <p className="mt-1 text-[10px] font-semibold text-red-600">One use only · Do not share this slip</p>
              <p className="mt-1 text-[9px] text-slate-400">Batch: {r.batch_label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
