import { NextResponse } from 'next/server';
import { batasiLaju } from '@/lib/batasLaju';
import { handleError } from '@/lib/http';
import { buatPermintaan } from '@/lib/services/permintaanService';

export async function POST(request) {
  try {
    batasiLaju(request, 'permintaan', 10);
    const body = await request.json();
    return NextResponse.json(await buatPermintaan(body), { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
