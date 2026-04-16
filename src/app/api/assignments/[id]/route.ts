import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { authed } = await getSession();
  if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) return NextResponse.json({ error: 'Bad id' }, { status: 400 });

  const body = await req.json();
  const data: { completed?: boolean; notes?: string } = {};
  if (typeof body.completed === 'boolean') data.completed = body.completed;
  if (typeof body.notes === 'string') data.notes = body.notes;

  const updated = await prisma.monthlyAssignment.update({
    where: { id: numId },
    data,
  });

  return NextResponse.json(updated);
}
