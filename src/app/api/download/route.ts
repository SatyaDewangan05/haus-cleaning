import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getHistory } from '@/lib/assignments';

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET() {
  const { authed } = await getSession();
  if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const history = await getHistory();

  const header = ['Month', 'Area', 'Person', 'Completed', 'Notes'].join(',');
  const rows = history.map(a =>
    [
      escapeCsv(a.monthKey),
      escapeCsv(a.area),
      escapeCsv(a.person),
      a.completed ? 'Yes' : 'No',
      escapeCsv(a.notes),
    ].join(',')
  );

  const csv = [header, ...rows].join('\r\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="cleaning-schedule.csv"',
    },
  });
}
