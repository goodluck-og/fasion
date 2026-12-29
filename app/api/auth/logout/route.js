import { NextResponse } from 'next/server';
import { clearAuthCookie } from '../../../../lib/auth';
import { errorResponse } from '../../../../lib/http';
import { checkOrigin } from '../../../../lib/security';

export async function POST(request) {
  try {
    checkOrigin(request);
    return clearAuthCookie(NextResponse.json({ ok: true }));
  } catch (error) {
    return errorResponse(error, 'Unable to log out.');
  }
}
