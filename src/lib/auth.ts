import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "./config";

const encoder = new TextEncoder();

type SecretVar = "ADMIN_JWT_SECRET" | "STUDENT_JWT_SECRET";

function getSecretKey(envVar: SecretVar) {
  const secret = process.env[envVar];
  if (!secret) {
    throw new Error(`${envVar} is not set in the environment.`);
  }
  return encoder.encode(secret);
}

const ADMIN_SESSION_SECONDS = 60 * 60 * 8; // 8 hours
const VOTER_SESSION_SECONDS = 60 * 60 * 2; // 2 hours — plenty to complete a ballot

export interface AdminSession extends JWTPayload {
  adminId: number;
  username: string;
  role: "admin";
}

export interface StudentSession extends JWTPayload {
  passkeyId: number;
  role: "student";
}

async function sign(payload: Record<string, unknown>, secretVar: SecretVar, seconds: number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${seconds}s`)
    .sign(getSecretKey(secretVar));
}

async function verify<T extends JWTPayload>(token: string, secretVar: SecretVar): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(secretVar));
    return payload as T;
  } catch {
    return null;
  }
}

// ---------- Admin session ----------

export async function createAdminSession(admin: { id: number; username: string }) {
  return sign({ adminId: admin.id, username: admin.username, role: "admin" }, "ADMIN_JWT_SECRET", ADMIN_SESSION_SECONDS);
}

export async function verifyAdminToken(token: string) {
  return verify<AdminSession>(token, "ADMIN_JWT_SECRET");
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const token = cookies().get(SESSION_COOKIE.admin)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

// ---------- Voter (pass key) session ----------

export async function createStudentSession(passkey: { id: number }) {
  return sign({ passkeyId: passkey.id, role: "student" }, "STUDENT_JWT_SECRET", VOTER_SESSION_SECONDS);
}

export async function verifyStudentToken(token: string) {
  return verify<StudentSession>(token, "STUDENT_JWT_SECRET");
}

export async function getStudentSession(): Promise<StudentSession | null> {
  const token = cookies().get(SESSION_COOKIE.student)?.value;
  if (!token) return null;
  return verifyStudentToken(token);
}

// ---------- API route guards ----------
// Usage inside a Route Handler:
//   const guard = await requireAdmin();
//   if (guard instanceof NextResponse) return guard;

export async function requireAdmin(): Promise<AdminSession | NextResponse> {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  return session;
}

export async function requireStudent(): Promise<StudentSession | NextResponse> {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  return session;
}

// ---------- Cookie helpers (used inside Route Handlers) ----------

export function setSessionCookie(res: NextResponse, name: string, token: string, maxAgeSeconds: number) {
  res.cookies.set(name, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(res: NextResponse, name: string) {
  res.cookies.set(name, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export const SESSION_SECONDS = { admin: ADMIN_SESSION_SECONDS, voter: VOTER_SESSION_SECONDS };
