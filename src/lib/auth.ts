import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'haus_session';
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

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

export async function verifyPin(pin: string): Promise<boolean> {
  const hash = process.env.PIN_HASH;
  if (!hash) return false;
  return bcrypt.compare(pin, hash);
}

export async function createSession(): Promise<string> {
  // Generate a cryptographically secure random token, then HMAC-sign it with the secret
  const secret = getSessionSecret();
  const randomBytes = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const payload = `${randomBytes}:${expiresAt}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

export async function validateSession(token: string): Promise<boolean> {
  const secret = getSessionSecret();
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    // Format: <randomBytes>:<expiresAt>:<sig>
    const lastColon = decoded.lastIndexOf(':');
    if (lastColon === -1) return false;
    const payload = decoded.slice(0, lastColon);
    const sig = decoded.slice(lastColon + 1);
    const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expectedSig, 'hex'))) {
      return false;
    }
    const expiresAt = parseInt(payload.split(':')[1], 10);
    return Date.now() < expiresAt;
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
