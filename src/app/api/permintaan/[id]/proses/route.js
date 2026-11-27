import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { prosesPermintaan } from '@/lib/services/permintaanService';

export async function POST(request, { params }) {
  try {
    const user = await requireAuth(['admin', 'petugas']);
    const { id } = await params;
    const body = await request.json();
    const hasil = await prosesPermintaan(parsePositiveId(id, 'ID permintaan'), body, user.id_pengguna);
    return NextResponse.json(hasil, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
