import { NextResponse } from 'next/server';
import { getPeople } from '@/lib/auth';

// Public endpoint – returns people names so the login page can render the person selector
export async function GET() {
  return NextResponse.json({ people: getPeople() });
}
