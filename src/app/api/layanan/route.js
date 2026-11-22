import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { buatLayanan, daftarLayanan } from '@/lib/services/layananService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await requireAuth(['admin', 'petugas']);
    const sp = request.nextUrl.searchParams;
    const data = await daftarLayanan({
      aktif: sp.get('aktif'),
      jenis: sp.get('jenis'),
    });
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request) {
  try {
    await requireAuth(['admin']);
    const body = await request.json();
    const hasil = await buatLayanan(body);
    return NextResponse.json(hasil, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
