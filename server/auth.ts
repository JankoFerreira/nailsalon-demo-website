import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Context, MiddlewareHandler } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { db } from './db';

const COOKIE = 'aurelia_session';
const SESSION_DAYS = 14;
const secure = process.env.COOKIE_SECURE !== 'false';

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password: string, stored: string) {
  const [, saltB64, hashB64] = stored.split('$');
  if (!saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(expected, actual);
}

const sha = (v: string) => createHash('sha256').update(v).digest('hex');

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD, or updates the password if it changed. */
export function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const count = (db.prepare('SELECT COUNT(*) AS n FROM admins').get() as { n: number }).n;
  if (email && password) {
    if (password.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');
    const row = db.prepare('SELECT hash FROM admins WHERE email = ?').get(email) as { hash: string } | undefined;
    if (!row) {
      db.prepare('INSERT INTO admins (email, hash, created_at) VALUES (?, ?, ?)').run(email, hashPassword(password), new Date().toISOString());
      console.log(`[auth] Admin account created for ${email}`);
    } else if (!verifyPassword(password, row.hash)) {
      db.prepare('UPDATE admins SET hash = ? WHERE email = ?').run(hashPassword(password), email);
      db.prepare('DELETE FROM sessions WHERE email = ?').run(email);
      console.log(`[auth] Admin password updated for ${email}`);
    }
  } else if (count === 0) {
    console.warn('[auth] No admin yet. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart to create one.');
  }
}

export function login(c: Context, email: string, password: string) {
  const row = db.prepare('SELECT email, hash FROM admins WHERE email = ?').get(email.trim().toLowerCase()) as { email: string; hash: string } | undefined;
  // Always run a hash so response time doesn't reveal whether the email exists.
  const ok = row ? verifyPassword(password, row.hash) : (verifyPassword(password, hashPassword('x')), false);
  if (!row || !ok) return null;
  const token = randomBytes(32).toString('base64url');
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, email, expires_at) VALUES (?, ?, ?)').run(sha(token), row.email, expires);
  setCookie(c, COOKIE, token, { httpOnly: true, secure, sameSite: 'Lax', path: '/', maxAge: SESSION_DAYS * 86_400 });
  return { email: row.email };
}

export function logout(c: Context) {
  const token = getCookie(c, COOKIE);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
  deleteCookie(c, COOKIE, { path: '/' });
}

export function currentAdmin(c: Context): string | null {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  const row = db.prepare('SELECT email, expires_at FROM sessions WHERE token_hash = ?').get(sha(token)) as { email: string; expires_at: number } | undefined;
  if (!row || row.expires_at < Date.now()) return null;
  return row.email;
}

export const requireAdmin: MiddlewareHandler = async (c, next) => {
  const email = currentAdmin(c);
  if (!email) return c.json({ error: 'Please sign in again.' }, 401);
  c.set('adminEmail' as never, email as never);
  await next();
};

/** Blocks cross-site form posts: browsers can't add this header without a CORS preflight. */
export const csrf: MiddlewareHandler = async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.header('x-requested-with') !== 'aurelia') {
    return c.json({ error: 'Request blocked.' }, 403);
  }
  await next();
};

const hits = new Map<string, number[]>();
/** Simple in-memory rate limit per IP. */
export function rateLimit(name: string, max: number, windowMs: number): MiddlewareHandler {
  return async (c, next) => {
    const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() || c.req.header('x-real-ip') || 'local';
    const key = `${name}:${ip}`;
    const now = Date.now();
    const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= max) return c.json({ error: 'Too many attempts. Please wait a few minutes and try again.' }, 429);
    list.push(now);
    hits.set(key, list);
    await next();
  };
}
