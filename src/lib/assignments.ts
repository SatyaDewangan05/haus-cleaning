import { prisma } from './db';
import { getPeople } from './auth';

const AREAS = ['Bathroom', 'Kitchen', 'Common Area'];
const MAX_MONTHS = 6;

export { getPeople };

export function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export async function ensureMonthAssignments(monthKey: string) {
  const existing = await prisma.monthlyAssignment.findMany({ where: { monthKey } });
  if (existing.length > 0) return existing;

  const people = getPeople();
  const [year, month] = monthKey.split('-').map(Number);
  const monthIndex = year * 12 + month;

  const assignments = AREAS.map((area, i) => ({
    monthKey,
    area,
    person: people[(i + monthIndex) % 3],
    completed: false,
    notes: '',
  }));

  await prisma.monthlyAssignment.createMany({ data: assignments });

  // Prune: keep only the most recent MAX_MONTHS months
  const allMonths = await prisma.monthlyAssignment.findMany({
    distinct: ['monthKey'],
    select: { monthKey: true },
    orderBy: { monthKey: 'asc' },
  });
  if (allMonths.length > MAX_MONTHS) {
    const toDelete = allMonths
      .slice(0, allMonths.length - MAX_MONTHS)
      .map(m => m.monthKey);
    await prisma.monthlyAssignment.deleteMany({
      where: { monthKey: { in: toDelete } },
    });
  }

  return prisma.monthlyAssignment.findMany({ where: { monthKey } });
}

export async function getAssignments(monthKey: string) {
  return prisma.monthlyAssignment.findMany({ where: { monthKey }, orderBy: { area: 'asc' } });
}

export async function getHistory() {
  return prisma.monthlyAssignment.findMany({
    orderBy: [{ monthKey: 'desc' }, { area: 'asc' }],
  });
}
