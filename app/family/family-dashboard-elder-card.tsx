'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Phone, Clock, Settings, CalendarClock, Pill, RefreshCw, CircleHelp } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { countMissed, elderStatus } from '@/lib/elder-status';

interface Reminder {
  id: string;
  status: 'pending' | 'taken' | 'missed' | 'snoozed';
  scheduledAt: string;
}
interface SosEvent {
  id: string;
  status: 'triggered' | 'acknowledged' | 'resolved';
  createdAt: string;
}
interface Appointment {
  id: string;
  doctorName: string;
  datetime: string;
}
interface DashboardData {
  recentSos: SosEvent[];
  todayReminders: Reminder[];
  upcomingAppointments: Appointment[];
}

/** One elder's "at a glance" status on the caregiver dashboard — SOS status,
 *  today's medication adherence, and the next appointment — all from the
 *  aggregate GET /api/v1/family/dashboard/{elderId} endpoint (already existed,
 *  just wasn't wired to any page before this). One fetch per card, mirroring
 *  how app/elder/elder-home-client.tsx fetches its own supplementary data. */
export function FamilyDashboardElderCard({
  elderId,
  elderName,
  phone,
  relationship,
  connectedSince,
}: {
  elderId: string;
  elderName: string;
  phone: string | null;
  relationship: string;
  connectedSince: string;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  // "Could not check" is its own answer. It must never fall through to "All clear".
  const [failed, setFailed] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    fetch(`/api/v1/family/dashboard/${elderId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success) setData(j.data);
        else setFailed(true);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [elderId]);

  useEffect(load, [load]);

  const status = data ? elderStatus(data.recentSos, data.todayReminders) : null;
  const sosTime = (at: string | Date) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  async function markSafe(sosId: string) {
    setClosing(true);
    setCloseError('');
    try {
      const res = await fetch(`/api/v1/emergency/sos/${sosId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resolve' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error();
      load();
    } catch {
      setCloseError('Could not save that. Please try again.');
    } finally {
      setClosing(false);
    }
  }

  const takenCount = data?.todayReminders.filter((r) => r.status === 'taken').length ?? 0;
  const totalCount = data?.todayReminders.length ?? 0;
  const missedCount = data ? countMissed(data.todayReminders, Date.now()) : 0;
  const nextAppointment = data?.upcomingAppointments?.[0];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>{elderName}</CardTitle>
          <CardDescription>{relationship}</CardDescription>
        </div>
        <Link
          href={`/family/elder/${elderId}/settings`}
          aria-label={`Language settings for ${elderName}`}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-text-secondary hover:bg-primary-50 hover:text-primary-900"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {loading ? (
          <p className="text-sm text-text-secondary">Loading…</p>
        ) : failed || !status ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-accent-50 px-3 py-2 text-sm font-semibold text-accent-900" role="status">
            <CircleHelp className="h-4 w-4 shrink-0" />
            <span className="flex-1">Could not check on {elderName} just now.</span>
            <Button variant="outline" onClick={load}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div
              role="status"
              className={`flex flex-col gap-3 rounded-xl px-3 py-3 text-base font-semibold sm:flex-row sm:items-center ${
                status.level === 'alert' ? 'bg-danger-50 text-danger-900' : status.level === 'watch' ? 'bg-accent-50 text-accent-900' : 'bg-success-50 text-success-900'
              }`}
            >
              <span className="flex flex-1 items-start gap-2">
                {status.level === 'ok' ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />}
                <span>
                {status.kind === 'sos_open' && `Needs help now. SOS at ${sosTime(status.sos.createdAt)}, not answered yet.`}
                {status.kind === 'sos_handled' && `SOS at ${sosTime(status.sos.createdAt)}. Someone is on it.`}
                {status.kind === 'medicines_missed' && `${status.missed === 1 ? '1 medicine' : `${status.missed} medicines`} missed today.`}
                {status.kind === 'all_clear' && 'All clear'}
                </span>
              </span>
              {(status.kind === 'sos_open' || status.kind === 'sos_handled') && (
                <Button variant="outline" disabled={closing} onClick={() => markSafe(status.sos.id)}>
                  {closing ? 'Saving…' : `${elderName} is safe now`}
                </Button>
              )}
            </div>
            {closeError && <p className="text-sm font-semibold text-danger-600">{closeError}</p>}

            <div className="flex items-center gap-2 text-sm text-text-secondary">
              <Pill className="h-4 w-4 shrink-0" />
              {totalCount === 0 ? (
                <span>No doses scheduled today</span>
              ) : (
                <span>
                  {takenCount} of {totalCount} doses taken today
                  {missedCount > 0 && (
                    <Badge variant="danger" className="ml-2">
                      {missedCount} missed
                    </Badge>
                  )}
                  {totalCount - takenCount - missedCount > 0 && (
                    <Badge variant="accent" className="ml-2">
                      {totalCount - takenCount - missedCount} still to take
                    </Badge>
                  )}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-sm text-text-secondary">
              <CalendarClock className="h-4 w-4 shrink-0" />
              {nextAppointment ? (
                <span>
                  {nextAppointment.doctorName} — {new Date(nextAppointment.datetime).toLocaleDateString()}
                </span>
              ) : (
                <span>No upcoming appointments</span>
              )}
            </div>
          </>
        )}
        <div className="flex flex-wrap items-center gap-4 text-sm text-text-secondary">
          {phone && (
            <a href={`tel:${phone}`} className="flex min-h-11 items-center gap-1.5 rounded-xl bg-primary-50 px-3 font-semibold text-primary-900">
              <Phone className="h-4 w-4" />
              Call {phone}
            </a>
          )}
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            Connected {connectedSince}
          </span>
        </div>

      </CardContent>
    </Card>
  );
}
