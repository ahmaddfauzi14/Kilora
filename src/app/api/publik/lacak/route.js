import { NextResponse } from 'next/server';
import { batasiLaju } from '@/lib/batasLaju';
import { handleError } from '@/lib/http';
import { lacakPesanan } from '@/lib/services/lacakService';

export async function POST(request) {
  try {
    batasiLaju(request, 'lacak', 5);
    const body = await request.json();
    return NextResponse.json(await lacakPesanan(body));
  } catch (e) {
    return handleError(e);
  }
}
