import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { laporanPendapatan } from '@/lib/services/laporanService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await requireAuth(['admin']);
    const sp = request.nextUrl.searchParams;
    const data = await laporanPendapatan({
      dari: sp.get('dari'),
      sampai: sp.get('sampai'),
    });
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}
