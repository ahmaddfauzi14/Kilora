import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { daftarPermintaan } from '@/lib/services/permintaanService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await requireAuth(['admin', 'petugas']);
    return NextResponse.json(await daftarPermintaan(request.nextUrl.searchParams.get('status')));
  } catch (e) {
    return handleError(e);
  }
}
