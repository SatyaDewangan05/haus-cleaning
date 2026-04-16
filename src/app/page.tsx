import { getSession } from '@/lib/auth';
import { ensureMonthAssignments, getMonthKey } from '@/lib/assignments';
import { redirect } from 'next/navigation';
import CleaningBoard from '@/components/CleaningBoard';

export default async function HomePage() {
  const { authed, person } = await getSession();
  if (!authed) redirect('/login');

  const monthKey = getMonthKey();
  const assignments = await ensureMonthAssignments(monthKey);

  return <CleaningBoard monthKey={monthKey} initialAssignments={assignments} currentPerson={person} />;
}
