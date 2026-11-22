import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { buatPelanggan, daftarPelanggan } from '@/lib/services/pelangganService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await requireAuth(['admin', 'petugas']);
    const sp = request.nextUrl.searchParams;
    const data = await daftarPelanggan({
      telepon: sp.get('telepon'),
      q: sp.get('q'),
    });
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request) {
  try {
    await requireAuth(['admin', 'petugas']);
    const body = await request.json();
    const hasil = await buatPelanggan(body);
    return NextResponse.json(hasil, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
