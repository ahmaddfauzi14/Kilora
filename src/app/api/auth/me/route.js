import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { handleError } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Belum login' }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (e) {
    return handleError(e);
  }
}
