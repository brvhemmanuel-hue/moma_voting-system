"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, KeyRound, Printer, Trash2, Wand2 } from "lucide-react";
import { AlertBox } from "@/components/AlertBox";
import { DEFAULT_BATCH_LABEL, DEFAULT_PASSKEY_LENGTH, MAX_PASSKEYS_PER_BATCH, PASSKEY_LENGTHS } from "@/lib/config";

interface PasskeyRow {
  id: number;
  code: string;
  batch_label: string;
  used: boolean;
  used_at: string | null;
  created_at: string;
}

interface BatchRow {
  batch_label: string;
  total: number;
  used: number;
}

interface Summary {
  total: number;
  used: number;
  unused: number;
}

type Status = "all" | "unused" | "used";

export default function PasskeysPage() {
  const [rows, setRows] = useState<PasskeyRow[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [summary, setSummary] = useState<Summary>({ total: 0, used: 0, unused: 0 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<Status>("all");
  const [batch, setBatch] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [count, setCount] = useState("50");
  const [digits, setDigits] = useState(String(DEFAULT_PASSKEY_LENGTH));
  const [label, setLabel] = useState("");
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error" | "warning"; text: string } | null>(null);
  const [lastBatch, setLastBatch] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const queryString = useCallback(
    (extra: Record<string, string> = {}) => {
      const p = new URLSearchParams();
      if (status !== "all") p.set("status", status);
      if (batch) p.set("batch", batch);
      if (debouncedSearch.replace(/\D/g, "")) p.set("q", debouncedSearch.replace(/\D/g, ""));
      for (const [k, v] of Object.entries(extra)) p.set(k, v);
      return p.toString();
    },
    [status, batch, debouncedSearch]
  );

  const load = useCallback(async () => {
    const thisRequest = ++requestId.current;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/passkeys?${queryString({ page: String(page) })}`);
      if (thisRequest !== requestId.current) return; // a newer request superseded this one
      if (res.ok) {
        const data = await res.json();
        if (thisRequest !== requestId.current) return;
        setRows(data.passkeys);
        setTotal(data.total);
        setPageSize(data.pageSize);
        setSummary(data.summary);
        setBatches(data.batches);
      }
    } finally {
      if (thisRequest === requestId.current) setLoading(false);
    }
  }, [queryString, page]);

  useEffect(() => {
    load();
  }, [load]);

  // Go back to page 1 whenever a filter changes.
  useEffect(() => {
    setPage(1);
  }, [status, batch, debouncedSearch]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/passkeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: Number(count), digits: Number(digits), batch_label: label }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error ?? "Failed to generate pass keys." });
        return;
      }
      setMessage({ type: "success", text: `${data.created} pass key(s) generated in batch “${data.batch_label}”.` });
      setLastBatch(data.batch_label);
      setLabel("");
      setStatus("all");
      setBatch("");
      setSearch("");
      setPage(1);
      load();
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this unused pass key?")) return;
    const res = await fetch(`/api/admin/passkeys/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ type: "error", text: data.error ?? "Could not delete pass key." });
      return;
    }
    load();
  }

  async function handleDeleteUnused() {
    const scope = batch ? `all UNUSED pass keys in batch “${batch}”` : "ALL unused pass keys";
    if (!confirm(`Delete ${scope}? Used pass keys are never deleted by this action.`)) return;
    const res = await fetch(`/api/admin/passkeys${batch ? `?batch=${encodeURIComponent(batch)}` : ""}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ type: "error", text: data.error ?? "Could not delete pass keys." });
      return;
    }
    setMessage({ type: "warning", text: `${data.deleted} unused pass key(s) deleted.` });
    setBatch("");
    load();
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const printHref = `/admin/passkeys/print?${queryString({ status: status === "all" ? "unused" : status })}`;
  const exportHref = `/api/admin/passkeys/export?${queryString()}`;

  const statCards = [
    { label: "Issued", value: summary.total },
    { label: "Unused", value: summary.unused },
    { label: "Used (Voted)", value: summary.used, gold: true },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-heading text-2xl font-extrabold text-moma-blue">Voting Pass Keys</h2>
        <p className="text-sm text-slate-500">
          Generate numeric pass keys, print them as slips and hand one to each student. A key works only once.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        {statCards.map((c) => (
          <div key={c.label} className="card p-4">
            <h5 className="text-[11px] font-bold uppercase tracking-wide text-slate-400 sm:text-xs">{c.label}</h5>
            <p className={`font-heading text-2xl font-extrabold sm:text-3xl ${c.gold ? "text-moma-gold-dark" : "text-moma-blue"}`}>
              {c.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="card mb-6 p-5">
        <h4 className="mb-4 flex items-center gap-2 font-heading text-lg font-bold text-moma-blue">
          <Wand2 size={18} strokeWidth={2.5} />
          Generate New Pass Keys
        </h4>
        <form onSubmit={handleGenerate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div>
            <label className="label" htmlFor="count">How many?</label>
            <input
              id="count"
              type="number"
              min={1}
              max={MAX_PASSKEYS_PER_BATCH}
              required
              className="input"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="digits">Digits per key</label>
            <select id="digits" className="input" value={digits} onChange={(e) => setDigits(e.target.value)}>
              {PASSKEY_LENGTHS.map((d) => (
                <option key={d} value={d}>
                  {d} digits{d === DEFAULT_PASSKEY_LENGTH ? " (recommended)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="label">Batch label (optional)</label>
            <input
              id="label"
              className="input"
              maxLength={60}
              placeholder={`e.g. Form 1A  (default: ${DEFAULT_BATCH_LABEL})`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <button type="submit" disabled={generating} className="btn-primary">
            <KeyRound size={16} strokeWidth={2.5} />
            {generating ? "Generating…" : "Generate"}
          </button>
        </form>
        <p className="mt-3 text-xs text-slate-500">
          Up to {MAX_PASSKEYS_PER_BATCH.toLocaleString()} keys per batch. Use batch labels (a class, a house, a polling
          desk) to keep track of who received which slips.
        </p>
      </div>

      {message && (
        <div className="mb-4 space-y-2">
          <AlertBox type={message.type} message={message.text} />
          {message.type === "success" && lastBatch && (
            <Link
              href={`/admin/passkeys/print?status=unused&batch=${encodeURIComponent(lastBatch)}`}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-moma-blue hover:underline"
            >
              <Printer size={15} />
              Print slips for this batch
            </Link>
          )}
        </div>
      )}

      <div className="card p-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:flex-1">
            <select className="input lg:max-w-[160px]" value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="Filter by status">
              <option value="all">All statuses</option>
              <option value="unused">Unused only</option>
              <option value="used">Used only</option>
            </select>
            <select className="input lg:max-w-[220px]" value={batch} onChange={(e) => setBatch(e.target.value)} aria-label="Filter by batch">
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b.batch_label} value={b.batch_label}>
                  {b.batch_label} ({b.used}/{b.total} used)
                </option>
              ))}
            </select>
            <input
              className="input lg:max-w-[220px]"
              inputMode="numeric"
              placeholder="Search a pass key…"
              value={search}
              onChange={(e) => setSearch(e.target.value.replace(/\D/g, ""))}
              aria-label="Search pass keys"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={printHref} className="btn-outline px-4 py-2 text-sm">
              <Printer size={15} strokeWidth={2.5} />
              Print Slips
            </Link>
            <a href={exportHref} className="btn-outline px-4 py-2 text-sm">
              <Download size={15} strokeWidth={2.5} />
              Export CSV
            </a>
            <button onClick={handleDeleteUnused} className="btn-danger px-4 py-2 text-sm">
              <Trash2 size={15} strokeWidth={2.5} />
              Delete Unused{batch ? " in Batch" : ""}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-3 py-2">Pass Key</th>
                <th className="px-3 py-2">Batch</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Used At</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-slate-400">Loading…</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-slate-400">
                    {summary.total === 0 ? "No pass keys yet. Generate your first batch above." : "No pass keys match these filters."}
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <code className="rounded bg-slate-100 px-2 py-1 font-mono text-base font-bold tracking-widest text-moma-navy">
                        {r.code}
                      </code>
                    </td>
                    <td className="px-3 py-2">{r.batch_label}</td>
                    <td className="px-3 py-2">
                      {r.used ? <span className="badge-green">Used</span> : <span className="badge bg-slate-100 text-slate-500">Unused</span>}
                    </td>
                    <td className="px-3 py-2 text-slate-500">{r.used_at ? new Date(r.used_at).toLocaleString() : "—"}</td>
                    <td className="px-3 py-2">
                      {r.used ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                        >
                          <Trash2 size={13} strokeWidth={2.5} />
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>
            {total.toLocaleString()} pass key{total === 1 ? "" : "s"} · page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-secondary px-3 py-1.5 text-sm">
              <ChevronLeft size={16} /> Prev
            </button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="btn-secondary px-3 py-1.5 text-sm">
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
