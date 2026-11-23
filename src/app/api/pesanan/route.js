import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { buatPesanan, daftarPesanan } from '@/lib/services/pesananService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await requireAuth(['admin', 'petugas']);
    const sp = request.nextUrl.searchParams;
    const data = await daftarPesanan({
      status: sp.get('status'),
      statusPembayaran: sp.get('status_pembayaran'),
      dari: sp.get('dari'),
      sampai: sp.get('sampai'),
      q: sp.get('q'),
      limit: sp.get('limit'),
      offset: sp.get('offset'),
    });
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request) {
  try {
    const user = await requireAuth(['admin', 'petugas']);
    const body = await request.json();
    const hasil = await buatPesanan(body, user.id_pengguna);
    return NextResponse.json(hasil, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
