import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError, parsePositiveId } from '@/lib/http';
import { tolakPermintaan } from '@/lib/services/permintaanService';

export async function POST(request, { params }) {
  try {
    const user = await requireAuth(['admin', 'petugas']);
    const { id } = await params;
    return NextResponse.json(
      await tolakPermintaan(parsePositiveId(id, 'ID permintaan'), user.id_pengguna)
    );
  } catch (e) {
    return handleError(e);
  }
}
