import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { generateToken, hashToken } from "@/lib/secrets";
import type { User, UserRole } from "@/lib/types";

export const SESSION_COOKIE = "umaykan_session";
const SESSION_DAYS = 30;

type UserRow = User & { password_hash?: string };

export async function createSession(userId: string): Promise<string> {
  const token = generateToken(32);
  const id = `ses_${nanoid(10)}`;
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [id, userId, hashToken(token), expires.toISOString()],
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.CURSOR_APP_ID || process.env.VERCEL),
    path: "/",
    expires,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await sql(`delete from sessions where token_hash = $1`, [hashToken(token)]);
  }
  jar.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<UserRow>(
    `select u.id, u.email, u.name, u.role, u.active, u.created_at
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1
       and s.expires_at > now()
       and u.active = true
     limit 1`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function verifyUserPassword(
  userId: string,
  password: string,
): Promise<boolean> {
  const rows = await sql<{ password_hash: string | null }>(
    `select password_hash from users where id = $1 and active = true limit 1`,
    [userId],
  );
  const hash = rows[0]?.password_hash;
  if (!hash) return false;
  return verifyPassword(password, hash);
}

export async function requireRole(roles: UserRole[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    redirect(user.role === "platform_admin" ? "/admin" : "/owner");
  }
  return user;
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<{ ok: true; role: UserRole } | { ok: false; error: string }> {
  const normalized = email.trim().toLowerCase();
  const rows = await sql<UserRow>(
    `select id, email, name, role, active, created_at, password_hash
     from users where email = $1 limit 1`,
    [normalized],
  );
  const user = rows[0];
  if (!user || !user.active || !user.password_hash) {
    return { ok: false, error: "Invalid email or password" };
  }
  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { ok: false, error: "Invalid email or password" };
  await createSession(user.id);
  return { ok: true, role: user.role };
}

export async function createUser(input: {
  email: string;
  name: string;
  password: string;
  role: UserRole;
}): Promise<User> {
  const id = `usr_${nanoid(10)}`;
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!email || !name) {
    throw new Error("Name and email are required");
  }
  const existing = await sql<{ id: string }>(
    `select id from users where email = $1 limit 1`,
    [email],
  );
  if (existing[0]) {
    throw new Error("That email is already in use");
  }
  const password_hash = await hashPassword(input.password);
  try {
    await sql(
      `insert into users (id, email, password_hash, name, role, active)
       values ($1,$2,$3,$4,$5,true)`,
      [id, email, password_hash, name, input.role],
    );
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
    if (code === "23505") {
      throw new Error("That email is already in use");
    }
    throw error;
  }
  const rows = await sql<User>(
    `select id, email, name, role, active, created_at
     from users where id = $1 limit 1`,
    [id],
  );
  if (!rows[0]) throw new Error("Failed to create user");
  return rows[0];
}
