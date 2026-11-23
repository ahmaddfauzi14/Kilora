import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { ringkasanDashboard } from '@/lib/services/laporanService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await requireAuth(['admin', 'petugas']);
    const data = await ringkasanDashboard(user.role);
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}
