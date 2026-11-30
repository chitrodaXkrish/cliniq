import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { pool } from "./db";
import { run, withUser } from "./tenant";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const COOKIE = "cliniq_session";
const SESSION_DAYS = 14;
const MOCK_SESSION_TOKEN = "cliniq_mock_admin_v1";
const MOCK_USER_ID = "00000000-0000-4000-8000-000000000001";
const MOCK_CLINIC_ID = "00000000-0000-4000-8000-000000000002";

export const MOCK_ADMIN_EMAIL = "admin@cliniq.com";
export const MOCK_ADMIN_PASSWORD = "Admin@1234";

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, keyHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  const key = await scryptAsync(password, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(keyHex, "hex");
  return key.length === expected.length && timingSafeEqual(key, expected);
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export type SessionUser = {
  sessionId: string;
  userId: string;
  clinicId: string | null;
  fullName: string;
  email: string;
  role: "doctor" | "receptionist" | null;
  isMock?: boolean;
};

export type Membership = {
  clinic_id: string;
  clinic_name: string;
  role: "doctor" | "receptionist";
};

export async function createSession(userId: string, clinicId: string | null) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await withUser(userId, (c) =>
    c.query(
      `insert into sessions (user_id, clinic_id, token_hash, expires_at) values ($1, $2, $3, $4)`,
      [userId, clinicId, sha256(token), expires],
    ),
  );
  const jar = await cookies();
  const h = await headers();
  // Only mark the cookie Secure when the request actually arrived over HTTPS,
  // otherwise browsers silently drop it on plain-HTTP hosts.
  const proto = (h.get("x-forwarded-proto") ?? "http").split(",")[0].trim();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    expires,
  });
}

export async function createMockSession() {
  const jar = await cookies();
  const h = await headers();
  const proto = (h.get("x-forwarded-proto") ?? "http").split(",")[0].trim();
  jar.set(COOKIE, MOCK_SESSION_TOKEN, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function setSessionClinic(userId: string, sessionId: string, clinicId: string | null) {
  await withUser(userId, (c) =>
    c.query("update sessions set clinic_id = $1 where id = $2", [clinicId, sessionId]),
  );
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    if (token !== MOCK_SESSION_TOKEN && process.env.DATABASE_URL) {
      await run(async (c) => {
        await c.query("begin");
        try {
          await c.query("select set_config('app.session_token_hash', $1, true)", [sha256(token)]);
          await c.query("delete from sessions where token_hash = $1", [sha256(token)]);
          await c.query("commit");
        } catch (err) {
          await c.query("rollback");
          throw err;
        }
      }).catch(() => undefined);
    }
  }
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  if (token === MOCK_SESSION_TOKEN) {
    // Browsers can retain the original offline demo cookie after the database
    // account has been provisioned. Upgrade that existing cookie into a real
    // doctor identity so navigation reaches the full application without a
    // sign-out/sign-in cycle. The static demo session remains the fallback.
    if (process.env.DATABASE_URL) {
      try {
        const user = await findUserByEmail(MOCK_ADMIN_EMAIL);
        if (user?.is_active) {
          const memberships = await listMemberships(user.id);
          const clinic = memberships[0];
          if (clinic) {
            return {
              sessionId: "demo-upgraded-session",
              userId: user.id,
              clinicId: clinic.clinic_id,
              fullName: user.full_name,
              email: user.email,
              role: clinic.role,
            };
          }
        }
      } catch {
        // Keep the offline demo usable when the database is down.
      }
    }
    return {
      sessionId: "mock-session",
      userId: MOCK_USER_ID,
      clinicId: MOCK_CLINIC_ID,
      fullName: "CLINIQ Admin",
      email: MOCK_ADMIN_EMAIL,
      role: "doctor",
      isMock: true,
    };
  }
  if (!process.env.DATABASE_URL) return null;

  try {
  const session = await run(async (c) => {
    await c.query("begin");
    try {
      await c.query("select set_config('app.session_token_hash', $1, true)", [sha256(token)]);
      const res = await c.query(
        `select id as session_id, user_id, clinic_id
           from sessions
          where token_hash = $1 and expires_at > now()
          limit 1`,
        [sha256(token)],
      );
      await c.query("commit");
      return res.rows[0] ?? null;
    } catch (err) {
      await c.query("rollback");
      throw err;
    }
  });
  if (!session) return null;

  const row = await withUser(session.user_id, async (c) => {
    const res = await c.query(
      "select full_name, email, is_active from users where id = $1 limit 1",
      [session.user_id],
    );
    const user = res.rows[0];
    return user?.is_active ? { ...session, ...user } : null;
  });
  if (!row) return null;

  let role: SessionUser["role"] = null;
  if (row.clinic_id) {
    role = await withUser(row.user_id, async (c) => {
      const res = await c.query(
        `select role from clinic_members
          where user_id = $1 and clinic_id = $2 and is_active limit 1`,
        [row.user_id, row.clinic_id],
      );
      return (res.rows[0]?.role as SessionUser["role"]) ?? null;
    });
    if (!role) return null; // membership revoked -> no access
  }

  return {
    sessionId: row.session_id,
    userId: row.user_id,
    clinicId: row.clinic_id,
    fullName: row.full_name,
    email: row.email,
    role,
  };
  } catch {
    // A stale DB-backed cookie must not prevent the independent demo login.
    return null;
  }
}

export async function listMemberships(userId: string): Promise<Membership[]> {
  return withUser(userId, async (c) => {
    const res = await c.query(
      `select cm.clinic_id, cl.name as clinic_name, cm.role
         from clinic_members cm
         join clinics cl on cl.id = cm.clinic_id
        where cm.user_id = $1 and cm.is_active and cl.is_active
        order by cl.name`,
      [userId],
    );
    return res.rows as Membership[];
  });
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export function roleLabel(role: SessionUser["role"]) {
  if (role === "doctor") return "Doctor";
  if (role === "receptionist") return "Receptionist";
  return "No clinic";
}

export async function findUserByEmail(email: string) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select set_config('app.user_email', $1, true)", [email]);
    const res = await client.query(
      `select id, email, full_name, password_hash, is_active
         from users where lower(email) = lower($1) limit 1`,
      [email],
    );
    await client.query("commit");
    return res.rows[0] ?? null;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}
