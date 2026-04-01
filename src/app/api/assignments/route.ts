import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { ensureMonthAssignments, getMonthKey } from '@/lib/assignments';

export async function GET() {
  const { authed } = await getSession();
  if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const monthKey = getMonthKey();
  const assignments = await ensureMonthAssignments(monthKey);
  return NextResponse.json({ monthKey, assignments });
}
