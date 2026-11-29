import Link from 'next/link';
import { Store, Inbox, CalendarClock, Car, Scale, Home, Bike, UserCheck, ChevronRight, Package, PackageCheck, ShieldCheck, Clock, type LucideIcon } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getServerUser } from '@/lib/server-session';
import { getFeatureSwitches } from '@/lib/feature-switches';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProviderProfileClient } from './provider-profile-client';
import { CommunityRequestsClient } from './community-requests-client';
import { ProviderAccountClient } from './account-client';

export const dynamic = 'force-dynamic';

/** One category-specific management page per self-service module, each a
 *  dedicated route (not inline sections here) so they're reachable from the
 *  sidebar nav (components/app-shell.tsx) regardless of which category a
 *  provider is — a category that was only ever an inline conditional
 *  section, with no nav link, was easy to mistake for "doesn't exist". */
const CATEGORY_PAGES: { category: string; href: string; label: string; description: string; icon: LucideIcon }[] = [
  { category: 'doctor', href: '/provider/appointments', label: 'Appointments', description: 'Manage your bookable time slots and see who’s booked', icon: CalendarClock },
  { category: 'auto_transport', href: '/provider/transport', label: 'Your rates & listings', description: 'Manage your rates, WhatsApp number, and availability', icon: Car },
  { category: 'legal_help', href: '/provider/advisory', label: 'Advisory profile & consultations', description: 'Manage your profile and move consultations along', icon: Scale },
  { category: 'insurance', href: '/provider/advisory', label: 'Advisory profile & consultations', description: 'Manage your profile and move consultations along', icon: Scale },
  { category: 'property_management', href: '/provider/property-management', label: 'Rates, clients & inspections', description: 'Set your rates and submit inspection reports', icon: Home },
  { category: 'delivery', href: '/provider/delivery', label: 'Your free time & vehicle', description: 'Tell EC when you can deliver, how far and how heavy', icon: Bike },
  { category: 'home_care_staff', href: '/provider/home-staff', label: 'Your home-care staff', description: 'Add each person, upload their ID and certificates, propose rates', icon: UserCheck },
];

/**
 * Provider home: what needs doing first, the forms second.
 *
 * The top of the page answers "what should I do now?": for a shop, its orders (with how many are
 * waiting) and its catalogue; for other kinds of provider, the one page built for them. Business
 * details, community listing and account settings are still here, folded away under headings a
 * provider opens when wanted, so a shopkeeper no longer scrolls past seventeen form fields to reach
 * their orders.
 */
export default async function ProviderHomePage() {
  const user = await getServerUser();

  const [listings, provider] = user
    ? await Promise.all([
        prisma.localListing.findMany({
          where: { addedById: user.id },
          include: { neighborhood: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        }),
        prisma.serviceProvider.findUnique({ where: { userId: user.id } }),
      ])
    : [[], null];

  const features = await getFeatureSwitches();
  const categoryPage = CATEGORY_PAGES.find(
    (c) => c.category === provider?.category && (c.category !== 'home_care_staff' || features.careStaff),
  );
  // Same rule as the menu (components/app-shell.tsx): every category without a page of its own
  // sells from a catalogue and receives orders.
  const isShop = Boolean(provider) && !CATEGORY_PAGES.some((c) => c.category === provider?.category);
  const [newOrders, toPack, itemCount] =
    provider && isShop
      ? await Promise.all([
          prisma.order.count({ where: { providerId: provider.id, status: 'paid' } }),
          prisma.order.count({ where: { providerId: provider.id, status: 'confirmed' } }),
          prisma.catalogItem.count({ where: { providerId: provider.id } }),
        ])
      : [0, 0, 0];
  const waiting = newOrders + toPack;
  const fold = 'rounded-2xl border border-border bg-surface';
  const foldTitle = 'flex min-h-14 cursor-pointer items-center px-4 text-lg font-bold text-text';

  return (
    <div>
      <h1 className="text-2xl font-bold text-text">
        {user?.name ? `Welcome, ${user.name}` : 'Provider'}
      </h1>
      <p className="mt-1 text-text-secondary">Your service provider account on EC.</p>

      {provider && (
        <p className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 font-semibold ${provider.verificationStatus === 'verified' ? 'bg-success-50 text-success-600' : 'bg-accent-50 text-accent-900'}`}>
          {provider.verificationStatus === 'verified' ? <ShieldCheck className="h-5 w-5 shrink-0" /> : <Clock className="h-5 w-5 shrink-0" />}
          {provider.verificationStatus === 'verified'
            ? 'EC has verified your business.'
            : provider.verificationStatus === 'rejected'
              ? 'EC could not verify your business. Open "Your business details" below to see why.'
              : 'EC is checking your business. You can set everything up while you wait.'}
        </p>
      )}

      {isShop && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link href="/provider/orders">
            <Card className={`h-full transition-shadow hover:shadow-md ${waiting > 0 ? 'border-2 border-accent-600 bg-accent-50' : ''}`}>
              <CardContent className="flex items-center gap-4 py-6">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface">
                  <PackageCheck className="h-7 w-7 text-primary-600" />
                </span>
                <div className="flex-1">
                  <p className="text-xl font-bold text-text">Orders</p>
                  <p className="text-text-secondary">
                    {newOrders > 0
                      ? `${newOrders === 1 ? '1 new order' : `${newOrders} new orders`} to accept`
                      : toPack > 0
                        ? `${toPack} to pack and hand over`
                        : 'Nothing waiting right now'}
                  </p>
                </div>
                <ChevronRight className="h-6 w-6 shrink-0 text-text-secondary" />
              </CardContent>
            </Card>
          </Link>
          <Link href="/provider/catalog">
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 py-6">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-50">
                  <Package className="h-7 w-7 text-primary-600" />
                </span>
                <div className="flex-1">
                  <p className="text-xl font-bold text-text">Your items</p>
                  <p className="text-text-secondary">
                    {itemCount === 0 ? 'Add your first item with a photo' : `${itemCount === 1 ? '1 item' : `${itemCount} items`} on sale`}
                  </p>
                </div>
                <ChevronRight className="h-6 w-6 shrink-0 text-text-secondary" />
              </CardContent>
            </Card>
          </Link>
        </div>
      )}

      {categoryPage && (
        <Link href={categoryPage.href} className="mt-6 block">
          <Card className="border-primary-100 bg-primary-50 transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4 pt-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface">
                <categoryPage.icon className="h-5 w-5 text-primary-600" />
              </span>
              <div className="flex-1">
                <p className="font-bold text-text">{categoryPage.label}</p>
                <p className="text-sm text-text-secondary">{categoryPage.description}</p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-text-secondary" />
            </CardContent>
          </Card>
        </Link>
      )}

      <h2 className="mt-10 text-lg font-bold text-text">Settings</h2>
      <div className="mt-3 flex flex-col gap-3">
        {/* Open until EC has verified the business: a new provider's first job is to fill this in. */}
        <details className={fold} open={provider?.verificationStatus !== 'verified'}>
          <summary className={foldTitle}>Your business details</summary>
      {provider && (
        <div className="p-4 pt-0">
          <ProviderProfileClient
            offersOn={features.offers}
            initial={{
              ...provider,
              featuredUntil: provider.featuredUntil?.toISOString() ?? null,
              lat: provider.lat?.toString() ?? null,
              lng: provider.lng?.toString() ?? null,
            }}
          />
        </div>
      )}
        </details>
        <details className={fold}>
          <summary className={foldTitle}>Join a community</summary>
      {provider && (
        <div className="p-4 pt-0">
          <CommunityRequestsClient />
        </div>
      )}
        </details>
        <details className={fold}>
          <summary className={foldTitle}>Your account and password</summary>
      <div className="p-4 pt-0">
        <ProviderAccountClient
          initial={{ name: user?.name ?? '', email: user?.email ?? null, phone: user?.phone ?? null }}
        />
      </div>
        </details>
        <details className={fold}>
          <summary className={foldTitle}>Where you are listed</summary>
          <div className="p-4 pt-0">
      {listings.length === 0 ? (
        <Card className="mt-3">
          <CardContent className="py-10 text-center text-text-secondary">
            You&rsquo;re not listed in any community directory yet. Residents or their management
            committee can add your business to their community&rsquo;s vendor list.
          </CardContent>
        </Card>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {listings.map((l) => (
            <Card key={l.id}>
              <CardContent className="flex items-start gap-4 pt-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50">
                  <Store className="h-5 w-5 text-primary-600" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-text">{l.name}</p>
                  <p className="text-sm text-text-secondary">
                    {l.category}
                    {l.neighborhood?.name ? ` · ${l.neighborhood.name}` : ''}
                  </p>
                  {l.verified && (
                    <Badge variant="success" className="mt-2">Verified</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
          </div>
        </details>
      </div>

      <Card className="mt-8 border-accent-100 bg-accent-50">
        <CardContent className="flex items-start gap-4 pt-6">
          <Inbox className="h-6 w-6 shrink-0 text-accent-600" />
          <div>
            <p className="font-bold text-text">Booking requests are coming</p>
            <p className="mt-1 text-sm text-text-secondary">
              Accepting and managing service requests from residents is not available yet. For now,
              residents contact you directly using the phone number in their community&rsquo;s vendor
              directory.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
