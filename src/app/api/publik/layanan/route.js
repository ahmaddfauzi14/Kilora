import { NextResponse } from 'next/server';
import { handleError } from '@/lib/http';
import { layananPublik } from '@/lib/services/permintaanService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await layananPublik());
  } catch (e) {
    return handleError(e);
  }
}
