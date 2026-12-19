import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { createStudentSession, setSessionCookie, SESSION_SECONDS } from "@/lib/auth";
import { isValidPasskeyFormat, normalizePasskey } from "@/lib/passkeys";
import { clearFailures, getClientIp, isRateLimited, recordFailure } from "@/lib/rateLimit";
import { SESSION_COOKIE, VOTER_LOGIN_MAX_FAILURES, VOTER_LOGIN_WINDOW_MINUTES } from "@/lib/config";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const code = normalizePasskey(typeof body?.passkey === "string" ? body.passkey : "");

  if (!code) {
    return NextResponse.json({ error: "Please enter your pass key." }, { status: 400 });
  }

  const ip = getClientIp(request);
  if (await isRateLimited("voter", ip, VOTER_LOGIN_MAX_FAILURES, VOTER_LOGIN_WINDOW_MINUTES)) {
    return NextResponse.json(
      { error: `Too many incorrect attempts from this network. Please wait ${VOTER_LOGIN_WINDOW_MINUTES} minutes and try again.` },
      { status: 429 }
    );
  }

  const rows = isValidPasskeyFormat(code)
    ? ((await sql`SELECT id, used FROM passkeys WHERE code = ${code}`) as { id: number; used: boolean }[])
    : [];
  const passkey = rows[0];

  if (!passkey) {
    await recordFailure("voter", ip);
    return NextResponse.json(
      { error: "Invalid pass key. Check the number on your slip and try again." },
      { status: 401 }
    );
  }

  if (passkey.used) {
    return NextResponse.json({ error: "This pass key has already been used to vote." }, { status: 403 });
  }

  await clearFailures("voter", ip);
  const token = await createStudentSession(passkey);
  const res = NextResponse.json({ ok: true });
  setSessionCookie(res, SESSION_COOKIE.student, token, SESSION_SECONDS.voter);
  return res;
}
