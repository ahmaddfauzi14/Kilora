import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { ubahStatusLayanan } from '@/lib/services/layananService';

export async function PATCH(request, { params }) {
  try {
    await requireAuth(['admin']);
    const { id } = await params;
    const idLayanan = parsePositiveId(id, 'ID layanan');
    const body = await request.json();
    const hasil = await ubahStatusLayanan(idLayanan, body?.is_active);
    return NextResponse.json(hasil);
  } catch (e) {
    return handleError(e);
  }
}
