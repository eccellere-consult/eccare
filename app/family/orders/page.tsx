import { getServerUser } from '@/lib/server-session';
import { getAcceptedElders } from '@/lib/family-elders';
import { OrdersTabs } from './orders-tabs';

export const dynamic = 'force-dynamic';

/** Same "For [Elder] / For myself" pattern as app/family/contacts/page.tsx —
 *  GET /api/v1/orders already defaults to the caller's own id and
 *  canAccessElder(callerId, callerId) already returns true, so this needed
 *  no backend change, just resolving both identities and letting the
 *  caregiver pick. */
export default async function FamilyOrdersPage() {
  const user = await getServerUser();
  if (!user) return null;

  const elders = await getAcceptedElders(user.id);

  return (
    <OrdersTabs
      elders={elders}
      self={{ id: user.id, name: user.name }}
    />
  );
}
