import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { buatPengguna, daftarPengguna } from '@/lib/services/authService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAuth(['admin']);
    const data = await daftarPengguna();
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request) {
  try {
    await requireAuth(['admin']);
    const body = await request.json();
    const hasil = await buatPengguna(body);
    return NextResponse.json(hasil, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
