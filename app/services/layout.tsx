import { AppShell } from '@/components/app-shell';
import { getServerUser } from '@/lib/server-session';
import { getFeatureSwitches } from '@/lib/feature-switches';
import type { PortalRole } from '@/components/app-shell';
import { LanguageProvider } from '@/lib/i18n/language-context';

export const dynamic = 'force-dynamic';

export default async function ServicesLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  const role: PortalRole = user?.role === 'caregiver' ? 'family' : (user?.role as PortalRole) ?? 'elder';

  const shell = (
    <AppShell role={role} userName={user?.name} features={await getFeatureSwitches()}>
      {children}
    </AppShell>
  );
  // Only elders have a chosen app language (same rule as app/community/layout.tsx). Without this
  // the Services pages fell back to English and lost the language switch.
  return user?.role === 'elder' ? (
    <LanguageProvider language={user.language} secondaryLanguage={user.secondaryLanguage}>
      {shell}
    </LanguageProvider>
  ) : (
    shell
  );
}
