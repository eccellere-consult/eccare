import { prisma } from '@/lib/db';
import { getServerSession } from '@/lib/server-session';
import { PeopleList } from './people-list';

export const dynamic = 'force-dynamic';

/** The elder's people as one list: emergency contacts (gold star) first, then everyone else. */
export default async function ElderContactsPage() {
  const session = await getServerSession();

  const [emergency, others] = session
    ? await Promise.all([
        prisma.emergencyContact.findMany({
          where: { userId: session.userId },
          orderBy: { callOrder: 'asc' },
          select: { id: true, name: true, phone: true, relationship: true },
        }),
        prisma.contact.findMany({
          where: { elderUserId: session.userId },
          orderBy: { name: 'asc' },
          select: { id: true, name: true, phone: true, category: true, providerType: true },
        }),
      ])
    : [[], []];

  return <PeopleList elderUserId={session?.userId ?? ''} initialEmergency={emergency} initialOthers={others} />;
}
