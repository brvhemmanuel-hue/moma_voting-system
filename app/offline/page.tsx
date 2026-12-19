import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Logo } from "@/components/Logo";
import { RefreshButton } from "@/components/RefreshButton";
import { SCHOOL_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: "You're Offline",
  robots: { index: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-moma-gradient px-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-moma-gold bg-black/30 p-8 text-center shadow-2xl backdrop-blur-md">
        <Logo size={80} className="mx-auto mb-5 border-4 border-moma-gold" />
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-moma-gold">
          <WifiOff size={32} strokeWidth={1.75} />
        </div>
        <h1 className="font-heading text-2xl font-extrabold text-moma-gold">You&apos;re offline</h1>
        <p className="mx-auto mt-3 max-w-xs text-sm text-white/80">
          {SCHOOL_NAME} voting needs an internet connection. Reconnect to Wi-Fi or mobile data, then try again. Your vote
          is only recorded once you submit it online.
        </p>
        <div className="mt-6">
          <RefreshButton />
        </div>
      </div>
    </main>
  );
}
