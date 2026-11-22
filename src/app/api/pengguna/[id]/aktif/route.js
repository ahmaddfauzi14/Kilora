import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { ubahStatusPengguna } from '@/lib/services/authService';

export async function PATCH(request, { params }) {
  try {
    const user = await requireAuth(['admin']);
    const { id } = await params;
    const idPengguna = parsePositiveId(id, 'ID pengguna');
    const body = await request.json();
    const hasil = await ubahStatusPengguna(idPengguna, body?.is_active, user.id_pengguna);
    return NextResponse.json(hasil);
  } catch (e) {
    return handleError(e);
  }
}
