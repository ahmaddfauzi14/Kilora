import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { buildCookieOptions, SESSION_COOKIE } from '@/lib/auth';
import { handleError } from '@/lib/http';
import { loginPengguna } from '@/lib/services/authService';

export async function POST(request) {
  try {
    const body = await request.json();
    const { user, token } = await loginPengguna(body);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, buildCookieOptions());
    return NextResponse.json({ user });
  } catch (e) {
    return handleError(e);
  }
}
