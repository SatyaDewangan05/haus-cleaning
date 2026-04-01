import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'haus_session';
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

// PIN hash env var names indexed by person position (0-based)
const PIN_HASH_KEYS = ['PIN_HASH_A', 'PIN_HASH_B', 'PIN_HASH_C'];

export function getPeople(): string[] {
  const env = process.env.PEOPLE_NAMES;
  if (env) {
    const names = env.split(',').map(n => n.trim()).filter(Boolean);
    if (names.length === 3) return names;
  }
  return ['Person A', 'Person B', 'Person C'];
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET environment variable must be set in production');
    }
    return 'dev-secret-haus-cleaning-not-for-production';
  }
  return secret;
}

function getPinHash(personName: string): string | null {
  const people = getPeople();
  const idx = people.indexOf(personName);
  if (idx === -1 || idx >= PIN_HASH_KEYS.length) return null;
  return process.env[PIN_HASH_KEYS[idx]] ?? null;
}

export async function verifyPin(pin: string, personName: string): Promise<boolean> {
  const hash = getPinHash(personName);
  if (!hash) return false;
  return bcrypt.compare(pin, hash);
}

export async function createSession(person: string): Promise<string> {
  const secret = getSessionSecret();
  const randomBytes = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  // Encode person name as base64 to avoid colon collisions in the token
  const encodedPerson = Buffer.from(person).toString('base64');
  const payload = `${randomBytes}:${expiresAt}:${encodedPerson}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

// Returns the person name if valid, or null if invalid/expired
export async function validateSession(token: string): Promise<string | null> {
  const secret = getSessionSecret();
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    // Format: <randomBytes>:<expiresAt>:<encodedPerson>:<sig>
    const lastColon = decoded.lastIndexOf(':');
    if (lastColon === -1) return null;
    const payload = decoded.slice(0, lastColon);
    const sig = decoded.slice(lastColon + 1);
    const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    const sigBuf = Buffer.from(sig, 'hex');
    const expectedSigBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expectedSigBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedSigBuf)) return null;
    const parts = payload.split(':');
    // parts[0]=randomBytes, parts[1]=expiresAt, parts[2]=encodedPerson
    if (parts.length < 3) return null;
    const expiresAt = parseInt(parts[1], 10);
    if (Date.now() >= expiresAt) return null;
    return Buffer.from(parts[2], 'base64').toString('utf8');
  } catch {
    return null;
  }
}

export async function getSession(): Promise<{ authed: boolean; person: string }> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return { authed: false, person: '' };
  const person = await validateSession(token);
  if (!person) return { authed: false, person: '' };
  return { authed: true, person };
}
