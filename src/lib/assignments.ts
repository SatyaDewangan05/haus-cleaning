import { prisma } from './db';

const AREAS = ['Bathroom', 'Kitchen', 'Common Area'];

function getDefaultPeople(): string[] {
  const env = process.env.PEOPLE_NAMES;
  if (env) {
    const names = env.split(',').map(n => n.trim()).filter(Boolean);
    if (names.length === 3) return names;
  }
  return ['Person A', 'Person B', 'Person C'];
}

export function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export async function ensureMonthAssignments(monthKey: string) {
  const existing = await prisma.monthlyAssignment.findMany({ where: { monthKey } });
  if (existing.length > 0) return existing;

  const people = getDefaultPeople();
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
  return prisma.monthlyAssignment.findMany({ where: { monthKey } });
}

export async function getAssignments(monthKey: string) {
  return prisma.monthlyAssignment.findMany({ where: { monthKey }, orderBy: { area: 'asc' } });
}
