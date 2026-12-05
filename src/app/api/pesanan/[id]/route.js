import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { detailPesanan, ubahPelangganPesanan } from '@/lib/services/pesananService';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  try {
    await requireAuth(['admin', 'petugas']);
    const { id } = await params;
    const idPesanan = parsePositiveId(id, 'ID pesanan');
    const data = await detailPesanan(idPesanan);
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(request, { params }) {
  try {
    await requireAuth(['admin', 'petugas']);
    const { id } = await params;
    const idPesanan = parsePositiveId(id, 'ID pesanan');
    const body = await request.json();
    const data = await ubahPelangganPesanan(idPesanan, body);
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}
