import { NextResponse } from 'next/server';
import { HttpError } from './security';

// Only messages we wrote ourselves reach the browser; everything else is logged.
export function errorResponse(error, fallback) {
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error(error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
