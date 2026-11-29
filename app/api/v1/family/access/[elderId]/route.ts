import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { canAccessElder } from '@/lib/family-access';

/** What this caregiver may do for this elder, so a screen can hide the buttons the server would
 *  refuse anyway (a "view only" caregiver must not be shown Add, Edit and Delete). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ elderId: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Please log in.' } }, { status: 401 });
  const { elderId } = await params;
  if (auth.userId === elderId) return NextResponse.json({ success: true, data: { canViewHealth: true, canManageMeds: true } });
  if (!(await canAccessElder(auth.userId, elderId))) {
    return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'You do not have access.' } }, { status: 403 });
  }
  const relation = await prisma.familyRelation.findUnique({
    where: { elderUserId_caregiverUserId: { elderUserId: elderId, caregiverUserId: auth.userId } },
    select: { canViewHealth: true, canManageMeds: true },
  });
  return NextResponse.json({ success: true, data: { canViewHealth: !!relation?.canViewHealth, canManageMeds: !!relation?.canManageMeds } });
}
