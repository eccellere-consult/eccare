import { getServerUser } from '@/lib/server-session';
import { getAcceptedElders } from '@/lib/family-elders';
import { getPrimaryNeighborhoodId } from '@/lib/community-access';
import { ContactsTabs } from './contacts-tabs';

export const dynamic = 'force-dynamic';

/** A caregiver's own emergency/all contacts are already fully supported by the
 *  underlying routes (canAccessElder(callerId, callerId) is true, and
 *  EmergencyContact/Contact are keyed by a generic userId) — this page just
 *  needs to stop dead-ending when there's no elder yet, and let the caregiver
 *  pick "for myself" instead of only ever showing the first linked elder. */
export default async function FamilyContactsPage() {
  const user = await getServerUser();
  if (!user) return null;

  const linked = await getAcceptedElders(user.id);
  const [elders, selfInCommunity] = await Promise.all([
    Promise.all(linked.map(async (e) => ({ ...e, inCommunity: Boolean(await getPrimaryNeighborhoodId(e.id)) }))),
    getPrimaryNeighborhoodId(user.id).then(Boolean),
  ]);

  return <ContactsTabs elders={elders} self={{ id: user.id, name: user.name, inCommunity: selfInCommunity }} />;
}
