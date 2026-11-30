import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { pool } from "./db";
import { run, withTenant, withUser } from "./tenant";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const COOKIE = "cliniq_session";
const SESSION_DAYS = 14;

export const MOCK_ADMIN_EMAIL = "admin@cliniq.com";

/** Overridable from the deployment environment; falls back to the published demo value. */
export const MOCK_ADMIN_PASSWORD = process.env.DEMO_PASSWORD ?? "Admin@1234";

/** Published demo credentials; they sign in to the real demo doctor account. */
export function isDemoCredentials(email: string, password: string) {
  return email.trim().toLowerCase() === MOCK_ADMIN_EMAIL && password === MOCK_ADMIN_PASSWORD;
}

const DEMO_DOCTOR = {
  fullName: "CLINIQ Admin",
  clinicName: "CLINIQ Demo Clinic",
  doctorDisplayName: "Dr. CLINIQ Admin",
  qualifications: "MBBS, MD (General Medicine)",
  registrationNumber: "DEMO-0001",
  phone: "080 4000 1234",
  addressLine1: "12 MG Road",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560001",
  consultationFee: 500,
  languages: ["English", "Kannada", "Hindi"],
};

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

export async function setSessionClinic(userId: string, sessionId: string, clinicId: string | null) {
  await withUser(userId, (c) =>
    c.query("update sessions set clinic_id = $1 where id = $2", [clinicId, sessionId]),
  );
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    if (process.env.DATABASE_URL) {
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

/**
 * Resolves the published demo credentials to a real doctor account in the
 * database. The account and its clinic are created on first use, so the demo
 * opens the normal dashboard and every record it creates is stored for real.
 */
export async function ensureDemoDoctor(): Promise<{ userId: string; clinicId: string }> {
  const userId = await ensureDemoUser();
  const memberships = await listMemberships(userId);
  const existing = memberships.find((m) => m.role === "doctor") ?? memberships[0];
  if (existing) return { userId, clinicId: existing.clinic_id };
  return { userId, clinicId: await provisionDemoClinic(userId) };
}

async function ensureDemoUser(): Promise<string> {
  const found = await findUserByEmail(MOCK_ADMIN_EMAIL);
  if (found) {
    if (!found.is_active) {
      await withUser(found.id, (c) =>
        c.query("update users set is_active = true where id = $1", [found.id]),
      );
    }
    return found.id;
  }

  const userId = randomUUID();
  const passwordHash = await hashPassword(MOCK_ADMIN_PASSWORD);
  try {
    await withUser(userId, (c) =>
      c.query(`insert into users (id, full_name, email, password_hash) values ($1,$2,$3,$4)`, [
        userId,
        DEMO_DOCTOR.fullName,
        MOCK_ADMIN_EMAIL,
        passwordHash,
      ]),
    );
    return userId;
  } catch (err) {
    if ((err as { code?: string }).code !== "23505") throw err;
    const raced = await findUserByEmail(MOCK_ADMIN_EMAIL);
    if (!raced) throw err;
    return raced.id;
  }
}

async function provisionDemoClinic(userId: string): Promise<string> {
  const clinicId = randomUUID();
  return withTenant({ clinicId, userId }, async (c) => {
    // Two first-time demo logins at once must not create two clinics.
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [`cliniq-demo-clinic:${userId}`]);
    const existing = await c.query(
      "select clinic_id from clinic_members where user_id = $1 and is_active limit 1",
      [userId],
    );
    if (existing.rows[0]) return existing.rows[0].clinic_id as string;

    const d = DEMO_DOCTOR;
    await c.query(
      `insert into clinics
         (id, name, doctor_display_name, phone, email, address_line1, city, state, pincode,
          consultation_fee, languages, prescription_header, prescription_footer)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        clinicId,
        d.clinicName,
        d.doctorDisplayName,
        d.phone,
        MOCK_ADMIN_EMAIL,
        d.addressLine1,
        d.city,
        d.state,
        d.pincode,
        d.consultationFee,
        d.languages,
        `${d.doctorDisplayName}\n${d.qualifications}\nReg. No. ${d.registrationNumber}`,
        "Get well soon. Please follow up as advised.",
      ],
    );
    await c.query(
      `insert into clinic_members (clinic_id, user_id, role, qualifications, registration_number)
       values ($1,$2,'doctor',$3,$4)`,
      [clinicId, userId, d.qualifications, d.registrationNumber],
    );
    await c.query("insert into clinic_counters (clinic_id) values ($1)", [clinicId]);
    return clinicId;
  });
}
