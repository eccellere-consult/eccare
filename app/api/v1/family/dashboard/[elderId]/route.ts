import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUser, toSafeUser } from '@/lib/auth';
import { canAccessElder } from '@/lib/family-access';
import { localTimeToUtcDate, todayIST } from '@/lib/medicine-slots';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ elderId: string }> },
) {
  const auth = await getAuthUser(req);
  if (!auth) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Please log in.' } },
      { status: 401 },
    );
  }

  const { elderId } = await params;

  // Accepted family link AND the age rule (see canAccessElder).
  if (auth.userId === elderId || !(await canAccessElder(auth.userId, elderId))) {
    return NextResponse.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'You do not have access.' } },
      { status: 403 },
    );
  }

  // "Today" is the elder's day in India, the same day the reminders themselves are made for. The
  // server's own midnight (UTC on the host) cut the day in the wrong place.
  const today = localTimeToUtcDate(todayIST(), '00:00');
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

  const [elder, recentSos, todayReminders, medications, appointments] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: elderId } }),
      prisma.sOSEvent.findMany({
        where: { userId: elderId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.medicationReminder.findMany({
        where: {
          userId: elderId,
          scheduledAt: { gte: today, lt: tomorrow },
        },
        include: { medication: true },
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.medication.findMany({
        where: { userId: elderId, isActive: true },
      }),
      prisma.appointment.findMany({
        where: { userId: elderId, status: 'upcoming' },
        orderBy: { datetime: 'asc' },
        take: 5,
      }),
    ]);

  return NextResponse.json({
    success: true,
    data: {
      elder: elder ? toSafeUser(elder) : null,
      recentSos,
      todayReminders,
      medications,
      upcomingAppointments: appointments,
    },
  });
}
