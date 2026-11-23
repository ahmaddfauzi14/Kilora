import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { naikkanStatusPesanan } from '@/lib/services/pesananService';

export async function PATCH(request, { params }) {
  try {
    const user = await requireAuth(['admin', 'petugas']);
    const { id } = await params;
    const idPesanan = parsePositiveId(id, 'ID pesanan');
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }
    const hasil = await naikkanStatusPesanan(idPesanan, body, user.id_pengguna);
    return NextResponse.json(hasil);
  } catch (e) {
    return handleError(e);
  }
}
