import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { hapusPelanggan, ubahPelanggan } from '@/lib/services/pelangganService';

export async function PUT(request, { params }) {
  try {
    await requireAuth(['admin']);
    const { id } = await params;
    const idPelanggan = parsePositiveId(id, 'ID pelanggan');
    const body = await request.json();
    const hasil = await ubahPelanggan(idPelanggan, body);
    return NextResponse.json(hasil);
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(_request, { params }) {
  try {
    await requireAuth(['admin']);
    const { id } = await params;
    const idPelanggan = parsePositiveId(id, 'ID pelanggan');
    await hapusPelanggan(idPelanggan);
    return new Response(null, { status: 204 });
  } catch (e) {
    return handleError(e, { method: 'DELETE' });
  }
}
