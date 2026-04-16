import { NextRequest, NextResponse } from 'next/server';
import { verifyPin, createSession, SESSION_COOKIE, getPeople } from '@/lib/auth';
import { prisma } from '@/lib/db';

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function getClientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recentAttempts = await prisma.loginAttempt.count({
    where: { ip, createdAt: { gte: windowStart } },
  });

  if (recentAttempts >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait 15 minutes.' },
      { status: 429 }
    );
  }

  // Clean up expired attempts
  await prisma.loginAttempt.deleteMany({
    where: { createdAt: { lt: windowStart } },
  });

  let pin: string;
  let person: string;
  try {
    const body = await req.json();
    pin = String(body.pin ?? '');
    person = String(body.person ?? '');
  } catch {
    await prisma.loginAttempt.create({ data: { ip } });
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  if (!/^\d{4}$/.test(pin)) {
    await prisma.loginAttempt.create({ data: { ip } });
    return NextResponse.json({ error: 'PIN must be 4 digits' }, { status: 400 });
  }

  const validPeople = getPeople();
  if (!validPeople.includes(person)) {
    await prisma.loginAttempt.create({ data: { ip } });
    return NextResponse.json({ error: 'Invalid person selected' }, { status: 400 });
  }

  const valid = await verifyPin(pin, person);
  if (!valid) {
    // Only record failed attempts toward the rate limit
    await prisma.loginAttempt.create({ data: { ip } });
    return NextResponse.json({ error: 'Invalid PIN' }, { status: 401 });
  }

  const token = await createSession(person);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return response;
}
