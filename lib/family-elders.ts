import { prisma } from '@/lib/db';

/** Every elder this caregiver is linked to (accepted invites only), oldest link first, so the same
 *  parent is always first. Screens that let a caregiver act "for" someone must offer all of them;
 *  showing only the first one made a second parent unreachable. */
export async function getAcceptedElders(caregiverUserId: string): Promise<{ id: string; name: string }[]> {
  const relations = await prisma.familyRelation.findMany({
    where: { caregiverUserId, inviteStatus: 'accepted' },
    select: { elderUserId: true, elderUser: { select: { name: true } } },
    orderBy: { createdAt: 'asc' },
  });
  return relations.map((r) => ({ id: r.elderUserId, name: r.elderUser.name }));
}
