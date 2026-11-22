import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { query } from '@/lib/db';
import { httpError } from '@/lib/http';

export const SESSION_COOKIE = 'kilora_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function getSecret() {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET;
  }
  return crypto
    .createHash('sha256')
    .update(process.env.DATABASE_URL || 'kilora-dev-fallback-secret')
    .digest('hex');
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(String(password), salt, expected.length);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function toBase64Url(str) {
  return Buffer.from(str, 'utf8').toString('base64url');
}

function fromBase64Url(b64) {
  return Buffer.from(b64, 'base64url').toString('utf8');
}

export function signSessionToken(user) {
  const payload = {
    id_pengguna: user.id_pengguna,
    username: user.username,
    nama_lengkap: user.nama_lengkap,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const data = JSON.parse(fromBase64Url(encoded));
    if (!data || !data.id_pengguna || !data.exp || data.exp < Date.now()) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Mengambil sesi pengguna aktif saat ini dari cookie dan memverifikasi status aktifnya di database.
 */
export async function getSessionUser() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  const parsed = verifySessionToken(rawToken);
  if (!parsed) return null;

  const { rows } = await query(
    `SELECT id_pengguna, username, nama_lengkap, role, is_active
     FROM pengguna
     WHERE id_pengguna = $1`,
    [parsed.id_pengguna]
  );
  const user = rows[0];
  if (!user || !user.is_active) return null;
  return {
    id_pengguna: user.id_pengguna,
    username: user.username,
    nama_lengkap: user.nama_lengkap,
    role: user.role,
  };
}

/**
 * Memastikan request terautentikasi dan (opsional) memiliki role yang diizinkan.
 */
export async function requireAuth(allowedRoles = null) {
  const user = await getSessionUser();
  if (!user) {
    throw httpError(401, 'Silakan login terlebih dahulu');
  }
  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    throw httpError(403, 'Akses ditolak: fitur ini hanya untuk Admin');
  }
  return user;
}

export function buildCookieOptions(maxAgeSeconds = SESSION_TTL_MS / 1000) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
    secure: process.env.COOKIE_SECURE === 'true',
  };
}
