import { isCaregiverEligible } from '@/lib/age';
import { getAcceptedElders } from '@/lib/family-elders';
import { getServerUser } from '@/lib/server-session';
import { getFeatureSwitches } from '@/lib/feature-switches';
import { ServicesClient } from './services-client';

export const dynamic = 'force-dynamic';

/** Same "For [Elder] / For myself" pattern as app/family/contacts/page.tsx,
 *  shown only for caregivers (an elder viewing their own Services page has
 *  nothing to toggle). Advisory, Bill Pay, and Property Management already
 *  accept an elderUserId param server-side and already default to the
 *  caller's own id — this just needed the UI to actually send one. */
export default async function ServicesPage() {
  const user = await getServerUser();

  const elders = user?.role === 'caregiver' && isCaregiverEligible(user) ? await getAcceptedElders(user.id) : [];

  return (
    <ServicesClient
      role={user?.role ?? null}
      elders={elders}
      self={user ? { id: user.id, name: user.name } : null}
      features={await getFeatureSwitches()}
    />
  );
}
