"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, KeyRound } from "lucide-react";
import { AuthPageHeader } from "@/components/AuthPageHeader";
import { AlertBox } from "@/components/AlertBox";
import { Footer } from "@/components/Footer";

export default function StudentLoginPage() {
  const router = useRouter();
  const [passkey, setPasskey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passkey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed.");
        return;
      }
      router.push("/student/vote");
      router.refresh();
    } catch {
      setError("Something went wrong. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-slate-100">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <AuthPageHeader title="Voter Portal" subtitle="Cast Your Vote Securely" />

          <div className="card overflow-hidden border-t-8 border-moma-blue">
            <div className="border-b-4 border-moma-blue bg-moma-gold px-6 py-6 text-center">
              <h2 className="font-heading text-xl font-extrabold text-moma-blue">VOTER PORTAL</h2>
              <p className="text-sm font-bold text-moma-navy/80">Enter your pass key to vote</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
              {error && <AlertBox type="error" message={error} />}

              <div>
                <label htmlFor="passkey" className="label">
                  Voting Pass Key
                </label>
                <div className="relative">
                  <KeyRound
                    size={20}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="passkey"
                    className="input py-4 pl-12 text-center font-heading text-2xl font-bold tracking-[0.25em]"
                    required
                    autoFocus
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    maxLength={10}
                    placeholder="••••••••"
                    value={passkey}
                    onChange={(e) => setPasskey(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  />
                </div>
                <p className="mt-2 text-center text-xs text-slate-500">
                  Type the number printed on the slip you were given. It can only be used once.
                </p>
              </div>

              <button type="submit" disabled={loading || passkey.length < 6} className="btn-primary w-full">
                {loading ? "Checking…" : "START VOTING"}
                {!loading && <ArrowRight size={18} strokeWidth={2.5} />}
              </button>
            </form>
          </div>

          <div className="mt-6 text-center">
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-moma-blue">
              <ArrowLeft size={14} />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
      <Footer variant="light" />
    </main>
  );
}
