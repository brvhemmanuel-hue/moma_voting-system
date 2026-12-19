import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createAdminSession, setSessionCookie, SESSION_SECONDS } from "@/lib/auth";
import { clearFailures, getClientIp, isRateLimited, recordFailure } from "@/lib/rateLimit";
import { ADMIN_LOGIN_MAX_FAILURES, ADMIN_LOGIN_WINDOW_MINUTES, SESSION_COOKIE } from "@/lib/config";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  const ip = getClientIp(request);
  if (await isRateLimited("admin", ip, ADMIN_LOGIN_MAX_FAILURES, ADMIN_LOGIN_WINDOW_MINUTES)) {
    return NextResponse.json(
      { error: `Too many failed attempts. Please wait ${ADMIN_LOGIN_WINDOW_MINUTES} minutes and try again.` },
      { status: 429 }
    );
  }

  const admins = (await sql`SELECT id, username, password FROM admins WHERE username = ${username}`) as {
    id: number;
    username: string;
    password: string;
  }[];

  const admin = admins[0];
  const valid = admin ? await verifyPassword(password, admin.password) : false;

  if (!admin || !valid) {
    await recordFailure("admin", ip);
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  await clearFailures("admin", ip);
  const token = await createAdminSession(admin);
  const res = NextResponse.json({ username: admin.username });
  setSessionCookie(res, SESSION_COOKIE.admin, token, SESSION_SECONDS.admin);
  return res;
}
