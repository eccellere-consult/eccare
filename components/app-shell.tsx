'use client';

import { useEffect, useState } from 'react';
import { DemoLockBanner } from '@/components/demo-lock-banner';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  X,
  MapPin,
  LogOut,
  Home,
  Users,
  User,
  UserPlus,
  LayoutDashboard,
  AlertTriangle,
  Kanban,
  Building2,
  Sparkles,
  HeartPulse,
  Briefcase,
  Languages,
  Package,
  PackageCheck,
  Flower2,
  Stethoscope,
  GraduationCap,
  HeartHandshake,
  Camera,
  MessageCircle,
  IndianRupee,
  CreditCard,
  Settings,
  Mail,
  Scale,
  Wrench,
  CalendarClock,
  Car,
  Bike,
  UserCheck,
  Megaphone,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/language-context';
import { languageLabel } from '@/lib/i18n/languages';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';
import { VoiceAssistant } from '@/components/voice-assistant';
import { ReminderStack } from '@/components/reminder-stack';
import { SosAlertBanner } from '@/components/sos-alert-banner';
import { HelpCountdown } from '@/components/sos/help-countdown';
import { FitLabel } from '@/components/fit-label';
import { ALL_OFF, type FeatureSwitches } from '@/lib/feature-switches-shared';

export type PortalRole = 'elder' | 'family' | 'admin' | 'provider';

const PORTAL_HOMES = new Set(['/elder', '/family', '/admin', '/provider']);

interface NavItem {
  label: string;
  /** Only ever set on the elder role's own items — see NAV_CONFIG.elder below.
   *  Family/admin/provider items have no translated chrome (their portals
   *  aren't wrapped in LanguageProvider), so this stays undefined for them. */
  labelKey?: TranslationKey;
  href: string;
  icon: LucideIcon;
}

const NAV_CONFIG: Record<PortalRole, { label: string; items: NavItem[] }> = {
  elder: {
    label: 'Golden Generation',
    items: [
      { label: 'Home', labelKey: 'nav.home', href: '/elder', icon: Home },
      { label: 'Contacts', labelKey: 'nav.contacts', href: '/elder/contacts', icon: Users },
      { label: 'Health', labelKey: 'nav.health', href: '/elder/health', icon: HeartPulse },
      { label: 'Community', labelKey: 'nav.community', href: '/community', icon: Building2 },
      { label: 'Services', labelKey: 'nav.services', href: '/services', icon: Sparkles },
      { label: 'Orders', labelKey: 'nav.orders', href: '/elder/orders', icon: PackageCheck },
      { label: 'Payments', labelKey: 'nav.payments', href: '/elder/payments', icon: IndianRupee },
      { label: 'Memories', labelKey: 'nav.memories', href: '/elder/memories', icon: Camera },
      { label: 'Profile', labelKey: 'nav.profile', href: '/elder/profile', icon: User },
    ],
  },
  family: {
    label: 'Family',
    items: [
      { label: 'Dashboard', href: '/family', icon: LayoutDashboard },
      { label: 'Health', href: '/family/health', icon: HeartPulse },
      { label: 'Contacts', href: '/family/contacts', icon: Users },
      { label: 'Community', href: '/community', icon: Building2 },
      { label: 'Services', href: '/services', icon: Sparkles },
      { label: 'Orders', href: '/family/orders', icon: PackageCheck },
      { label: 'Payments', href: '/family/payments', icon: IndianRupee },
      { label: 'Plan & billing', href: '/family/plan', icon: CreditCard },
      { label: 'Memories', href: '/family/memories', icon: Camera },
      { label: 'SOS History', href: '/family/sos-history', icon: AlertTriangle },
      { label: 'Invite Elder', href: '/family/invite', icon: UserPlus },
      { label: 'Profile', href: '/family/profile', icon: User },
    ],
  },
  admin: {
    label: 'Admin',
    items: [
      { label: 'Overview', href: '/admin', icon: LayoutDashboard },
      { label: 'Users', href: '/admin/users', icon: Users },
      { label: 'Communities', href: '/admin/communities', icon: Building2 },
      { label: 'Community Applications', href: '/admin/community-applications', icon: MapPin },
      { label: 'Partner Enquiries', href: '/admin/partner-enquiries', icon: HeartHandshake },
      { label: 'Offers & ads', href: '/admin/offers', icon: Megaphone },
      { label: 'SOS Feed', href: '/admin/sos-feed', icon: AlertTriangle },
      { label: 'Backlog', href: '/admin/backlog', icon: Kanban },
      { label: 'Quotes', href: '/admin/quotes', icon: Sparkles },
      { label: 'Wellness', href: '/admin/wellness', icon: Flower2 },
      { label: 'Health Bulletins', href: '/admin/health-bulletins', icon: Stethoscope },
      { label: 'Self-Help Guides', href: '/admin/help-guides', icon: GraduationCap },
      { label: 'Providers', href: '/admin/providers', icon: Briefcase },
      { label: 'Home-care staff', href: '/admin/home-staff', icon: UserCheck },
      { label: 'Delivery', href: '/admin/delivery', icon: Bike },
      { label: 'Volunteers', href: '/admin/volunteers', icon: HeartHandshake },
      { label: 'Newsletters', href: '/admin/newsletters', icon: Mail },
      { label: 'Advisory', href: '/admin/advisory', icon: Scale },
      { label: 'Property Management', href: '/admin/property', icon: Wrench },
      { label: 'WhatsApp Invite', href: '/admin/invite', icon: MessageCircle },
      { label: 'WhatsApp Messages', href: '/admin/whatsapp-messages', icon: MessageCircle },
      { label: 'Pricing', href: '/admin/pricing', icon: IndianRupee },
      { label: 'Settings', href: '/admin/settings', icon: Settings },
      { label: 'Profile', href: '/admin/profile', icon: User },
    ],
  },
  // Provider is deliberately not a static list here — which nav items make
  // sense depends entirely on which category the account registered under
  // (a Retail provider has no use for "Appointments", a Doctor has no use
  // for "Catalog"). See getProviderNavItems below, used in place of this
  // entry whenever role === 'provider'.
  provider: {
    label: 'Provider',
    items: [{ label: 'Overview', href: '/provider', icon: LayoutDashboard }],
  },
};

/** Only the nav items relevant to the provider's own registered category —
 *  each self-service module (Appointments/Transport/Advisory/Property mgmt)
 *  is specific to the one category it was built for, and the generic
 *  Catalog/Orders pair is for every other category (Retail, Pharmacy,
 *  Grocery, Nursing, Physiotherapy, Food & Restaurant, Others). `category`
 *  is undefined before a provider profile even exists yet — Overview alone
 *  covers that case, same as any other unresolved state. */
function getProviderNavItems(category: string | null | undefined): NavItem[] {
  const items: NavItem[] = [{ label: 'Overview', href: '/provider', icon: LayoutDashboard }];

  switch (category) {
    case 'doctor':
      items.push({ label: 'Appointments', href: '/provider/appointments', icon: CalendarClock });
      break;
    case 'auto_transport':
      items.push({ label: 'Transport', href: '/provider/transport', icon: Car });
      break;
    case 'legal_help':
    case 'insurance':
      items.push({ label: 'Advisory', href: '/provider/advisory', icon: Scale });
      break;
    case 'delivery':
      items.push({ label: 'Delivery', href: '/provider/delivery', icon: Bike });
      break;
    case 'property_management':
      items.push({ label: 'Property Management', href: '/provider/property-management', icon: Home });
      break;
    case 'home_care_staff':
      // Their page (Home-care staff) is added by withFeatureItems once the feature is On.
      break;
    default:
      // Retail, Pharmacy, Grocery, Nursing, Physiotherapy, Food & Restaurant,
      // Others, or no category yet — the generic catalog/order self-service.
      items.push({ label: 'Catalog', href: '/provider/catalog', icon: Package });
      items.push({ label: 'Orders', href: '/provider/orders', icon: PackageCheck });
  }

  return items;
}

/** Menu items of launch-day features, shown only once the admin switches the feature On
 *  (lib/feature-switches.ts). Elder and family get them just above Profile. */
function withFeatureItems(
  role: PortalRole,
  items: NavItem[],
  providerCategory: string | null | undefined,
  features: FeatureSwitches,
): NavItem[] {
  const extra: NavItem[] = [];
  if (role === 'elder' || role === 'family') {
    if (features.offers) {
      extra.push({ label: 'Offers', labelKey: role === 'elder' ? 'nav.offers' : undefined, href: '/services/offers', icon: Megaphone });
    }
    if (extra.length === 0) return items;
    const profileAt = items.findIndex((i) => i.href.endsWith('/profile'));
    const at = profileAt === -1 ? items.length : profileAt;
    return [...items.slice(0, at), ...extra, ...items.slice(at)];
  }
  if (role === 'provider') {
    if (features.careStaff && providerCategory === 'home_care_staff') {
      extra.push({ label: 'Home-care staff', href: '/provider/home-staff', icon: UserCheck });
    }
    if (features.offers) extra.push({ label: 'Offers & ads', href: '/provider/marketing', icon: Megaphone });
    return [...items, ...extra];
  }
  return items;
}

function LanguageToggle({ compact }: { compact?: boolean }) {
  const lang = useLanguage();
  if (!lang || !lang.secondaryLanguage) return null;

  return (
    <button
      onClick={lang.toggle}
      aria-label={`Switch language to ${languageLabel(lang.secondaryLanguage)}`}
      className={cn(
        'flex items-center gap-2 rounded-full border border-border bg-bg font-semibold text-text-secondary hover:bg-primary-50 hover:text-primary-900 pointer-coarse:py-3',
        compact ? 'px-3 py-2 text-xs' : 'w-full justify-center px-3 py-3 text-sm',
      )}
    >
      <Languages className="h-4 w-4 shrink-0" />
      <span>{languageLabel(lang.language)}</span>
    </button>
  );
}

interface AppShellProps {
  role: PortalRole;
  userName?: string;
  /** Only meaningful when role === 'provider' — see getProviderNavItems. */
  providerCategory?: string | null;
  /** Account pre-dates the date-of-birth requirement: shows a prompt to add one. */
  needsDateOfBirth?: boolean;
  /** Launch-day features that are On (lib/feature-switches.ts). Omitted = all Off. */
  features?: FeatureSwitches;
  children: React.ReactNode;
}

export function AppShell({ role, userName, providerCategory, needsDateOfBirth, features = ALL_OFF, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const lang = useLanguage();
  const t = (key: TranslationKey) => translate(key, lang?.language ?? 'en');
  const { label: portalLabel } = NAV_CONFIG[role];
  // lang is only non-null on the elder portal (the only one wrapped in
  // LanguageProvider), so this naturally leaves family/admin/provider chrome
  // in English while translating the elder's.
  const displayPortalLabel = lang ? t('nav.portalLabel.elder') : portalLabel;
  const navItems = withFeatureItems(
    role,
    role === 'provider' ? getProviderNavItems(providerCategory) : NAV_CONFIG[role].items,
    providerCategory,
    features,
  );
  // A portal's own home (/elder, /family, ...) is "here" only on that exact page; otherwise Home lit
  // up on every page of the portal, alongside the page really open.
  const isActive = (href: string) => pathname === href || (!PORTAL_HOMES.has(href) && pathname.startsWith(href + '/'));
  const logOutLabel = lang ? t('nav.logOut') : 'Log out';

  // The phone's bottom bar. Family, shops and admin: the first four places, with the menu button at
  // the top right for the rest, as it always was. An elder's bar is Home, Contacts, Health, Community
  // and a labelled "More"; the red Help button sits at the top of every elder screen.
  const [helpOpen, setHelpOpen] = useState(false);
  const needsMore = role === 'elder' && navItems.length > 5;
  const barItems = navItems.slice(0, 4);
  const moreLabel = lang ? t('nav.more') : 'More';
  const helpLabel = lang ? t('nav.help') : 'Help';

  // A shop sees how many orders are waiting on it, on the Orders link, wherever it is in the portal.
  const hasOrdersLink = role === 'provider' && navItems.some((i) => i.href === '/provider/orders');
  const [ordersWaiting, setOrdersWaiting] = useState(0);
  useEffect(() => {
    if (!hasOrdersLink) return;
    let stopped = false;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      fetch('/api/v1/provider/orders/waiting', { credentials: 'include' })
        .then((r) => r.json())
        .then((j) => {
          if (!stopped && j?.success) setOrdersWaiting((j.data.newOrders ?? 0) + (j.data.toPack ?? 0));
        })
        .catch(() => {});
    };
    check();
    const timer = setInterval(check, 30_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [hasOrdersLink, pathname]);
  const waitingBadge = (href: string) =>
    href === '/provider/orders' && ordersWaiting > 0 ? (
      <span
        aria-label={`${ordersWaiting} waiting`}
        className="absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-600 px-1 text-xs font-bold text-white"
      >
        {ordersWaiting}
      </span>
    ) : null;

  async function handleLogout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-bg lg:flex">
      {/* Sidebar — tablet landscape and up */}
      <aside className="hidden shrink-0 border-r border-border bg-surface md:flex md:w-20 md:flex-col lg:w-64">
        <div className="flex h-16 items-center gap-2 border-b border-border px-4 lg:px-6">
          <span className="text-2xl font-black text-primary-600">EC</span>
          <span className="hidden text-sm font-semibold text-text-secondary lg:inline">{displayPortalLabel}</span>
        </div>
        {role === 'elder' && (
          <div className="p-3 pb-0">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="flex w-full flex-col items-center justify-center gap-1 rounded-xl bg-danger-600 px-2 py-3 text-xs font-bold text-white hover:bg-danger-900 lg:flex-row lg:gap-2 lg:text-base"
            >
              <AlertTriangle className="h-6 w-6 shrink-0" />
              {helpLabel}
            </button>
          </div>
        )}
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl px-1 py-3 text-sm font-semibold transition-colors pointer-coarse:py-4 lg:flex-row lg:gap-3 lg:px-3',
                  active
                    ? 'bg-primary-50 text-primary-900'
                    : 'text-text-secondary hover:bg-primary-50 hover:text-primary-900',
                )}
              >
                <span className="relative shrink-0"><item.icon className="h-5 w-5" />{waitingBadge(item.href)}</span>
                <span className="text-center text-[11px] leading-tight lg:text-left lg:text-sm">{item.labelKey && lang ? t(item.labelKey) : item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3">
          <div className="hidden lg:block lg:pb-2">
            <LanguageToggle />
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-text-secondary hover:bg-danger-50 hover:text-danger-900"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span className="hidden lg:inline">{logOutLabel}</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-border bg-surface px-4 py-2 md:hidden">
        {/* An elder's top bar also holds the Help button, so on a phone the portal name sits under
            the EC mark, small, where it always fits. */}
        <div className={cn('flex min-w-0', role === 'elder' ? 'flex-col leading-none sm:flex-row sm:items-center sm:gap-2' : 'items-center gap-2')}>
          <span className="text-xl font-black text-primary-600">EC</span>
          <span className={cn('font-semibold text-text-secondary', role === 'elder' ? 'break-words text-[11px] leading-tight sm:text-sm' : 'text-sm')}>{displayPortalLabel}</span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          {role === 'elder' && (
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-danger-600 px-4 text-base font-bold text-white"
            >
              <AlertTriangle className="h-5 w-5 shrink-0" />
              {helpLabel}
            </button>
          )}
          <LanguageToggle compact />
          {!needsMore && (
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-primary-50"
            >
              <Menu className="h-6 w-6 text-text" />
            </button>
          )}
        </div>
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-72 max-w-[85vw] overflow-y-auto overscroll-contain bg-surface p-4 pb-10 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-text-secondary">{userName ?? displayPortalLabel}</span>
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-primary-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold',
                      active ? 'bg-primary-50 text-primary-900' : 'text-text-secondary hover:bg-primary-50',
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.labelKey && lang ? t(item.labelKey) : item.label}
                  </Link>
                );
              })}
              <button
                onClick={handleLogout}
                className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold text-danger-600 hover:bg-danger-50"
              >
                <LogOut className="h-5 w-5" />
                {logOutLabel}
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 pb-20 md:pb-0">
        <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-8">
          <DemoLockBanner />
          {needsDateOfBirth && (role === 'elder' || role === 'family') && (
            <Link
              href={role === 'elder' ? '/elder/profile' : '/family/profile'}
              className="mb-4 block rounded-xl border border-accent-100 bg-accent-50 p-3 text-sm font-semibold text-accent-900 hover:bg-accent-100"
            >
              Please add your date of birth — it sets up the right account features for you. Tap here to add it.
            </Link>
          )}
          {children}
          <footer className="mt-12 flex justify-center gap-4 border-t border-border pt-6 text-xs text-text-secondary">
            <Link href="/newsletter" className="hover:text-primary-600 hover:underline">Newsletter</Link>
            <Link href="/terms" className="hover:text-primary-600 hover:underline">Terms &amp; Conditions</Link>
            <Link href="/privacy" className="hover:text-primary-600 hover:underline">Privacy Policy</Link>
          </footer>
          {/* Room at the very end of an elder's page, so its last button can always be scrolled clear
              of Arya's floating button and of a reminder card when one is showing. */}
          {role === 'elder' && <div aria-hidden style={{ height: 'calc(6rem + var(--reminder-space, 0px))' }} />}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid items-stretch gap-1 border-t border-border bg-surface px-1 py-2 md:hidden"
        style={{ gridTemplateColumns: `repeat(${barItems.length + (needsMore ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {barItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-2 font-semibold pointer-coarse:py-3',
                active ? 'text-primary-600' : 'text-text-secondary',
              )}
            >
              <span className="relative"><item.icon className="h-6 w-6" />{waitingBadge(item.href)}</span>
              <FitLabel>{item.labelKey && lang ? t(item.labelKey) : item.label}</FitLabel>
            </Link>
          );
        })}
        {needsMore && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className={cn(
              'flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-2 font-semibold pointer-coarse:py-3',
              barItems.some((i) => isActive(i.href)) ? 'text-text-secondary' : 'text-primary-600',
            )}
          >
            <Menu className="h-6 w-6" />
            <FitLabel>{moreLabel}</FitLabel>
          </button>
        )}
      </nav>

      {helpOpen && <HelpCountdown onClose={() => setHelpOpen(false)} />}

      {role === 'elder' && (
        <>
          <ReminderStack />
          <VoiceAssistant userName={userName} />
          {/* An elder can themselves be a community's committee/admin —
              self-gates via GET /community/me, renders nothing otherwise. */}
          <SosAlertBanner source="committee" />
        </>
      )}
      {role === 'family' && (
        <>
          <SosAlertBanner source="family" />
          {/* Same self-gating as above — a caregiver can also be committee/admin
              in their own residents' community. */}
          <SosAlertBanner source="committee" />
        </>
      )}
    </div>
  );
}
