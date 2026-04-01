import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'haus_session';
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function verifyPin(pin: string): Promise<boolean> {
  const hash = process.env.PIN_HASH;
  if (!hash) return false;
  return bcrypt.compare(pin, hash);
}

export async function createSession(): Promise<string> {
  const secret = process.env.SESSION_SECRET ?? 'dev-secret-change-me';
  const token = Buffer.from(`${Date.now()}:${secret}`).toString('base64');
  return token;
}

export async function validateSession(token: string): Promise<boolean> {
  const secret = process.env.SESSION_SECRET ?? 'dev-secret-change-me';
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [tsStr, ...rest] = decoded.split(':');
    const storedSecret = rest.join(':');
    if (storedSecret !== secret) return false;
    const ts = parseInt(tsStr, 10);
    return Date.now() - ts < SESSION_DURATION_MS;
  } catch {
    return false;
  }
}

export async function getSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  return validateSession(token);
}
