import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

const DEFAULT_USERNAME = "admin";
const DEFAULT_PASSWORD = "admin123";

/**
 * One-time setup. Open this URL in your browser after deploying:
 *
 *   /api/setup?key=YOUR_SETUP_SECRET
 *
 * It (1) creates any missing database tables, then (2) creates the default
 * admin account. Safe to open again — it never duplicates anything.
 *
 * Locked out? Open  /api/setup?key=YOUR_SETUP_SECRET&reset=1  to set the admin
 * login back to  admin / admin123  (the key proves you own the deployment).
 */
export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");
  const reset = request.nextUrl.searchParams.get("reset") === "1";

  if (!process.env.SETUP_SECRET) {
    return NextResponse.json(
      { error: "SETUP_SECRET is not set. Add it under Vercel → Settings → Environment Variables, then redeploy." },
      { status: 500 }
    );
  }
  if (key !== process.env.SETUP_SECRET) {
    return NextResponse.json(
      { error: "Unauthorized. The ?key= in the link must exactly match your SETUP_SECRET variable." },
      { status: 401 }
    );
  }

  try {
    await ensureSchema();

    const rows = (await sql`SELECT id FROM admins WHERE username = ${DEFAULT_USERNAME}`) as { id: number }[];
    const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM admins`) as { count: number }[];

    if (reset) {
      const hashed = await hashPassword(DEFAULT_PASSWORD);
      if (rows.length > 0) {
        await sql`UPDATE admins SET password = ${hashed} WHERE username = ${DEFAULT_USERNAME}`;
      } else {
        await sql`INSERT INTO admins (username, password) VALUES (${DEFAULT_USERNAME}, ${hashed})`;
      }
      // Also clear any login lock-out so you can sign in straight away.
      await sql`DELETE FROM login_attempts WHERE scope = 'admin'`;
      return NextResponse.json({
        message: "Admin login reset. Sign in with the username and password below, then change the password in Settings.",
        username: DEFAULT_USERNAME,
        password: DEFAULT_PASSWORD,
      });
    }

    if (count > 0) {
      return NextResponse.json({
        message: "Database is ready and an admin account already exists. Nothing was changed.",
        hint: "Forgot the admin password? Open this same link with &reset=1 added to the end.",
      });
    }

    const hashed = await hashPassword(DEFAULT_PASSWORD);
    await sql`INSERT INTO admins (username, password) VALUES (${DEFAULT_USERNAME}, ${hashed})`;

    return NextResponse.json({
      message: "Database tables created and default admin account created. Please log in and change the password immediately.",
      username: DEFAULT_USERNAME,
      password: DEFAULT_PASSWORD,
      warning: "Change this password right away from Admin > Settings.",
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error: "Could not set up the database.",
        detail,
        fix: "Check that DATABASE_URL in Vercel is the full Neon connection string (starts with postgresql:// and ends with ?sslmode=require), then redeploy.",
      },
      { status: 500 }
    );
  }
}
