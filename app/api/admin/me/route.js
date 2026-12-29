import { NextResponse } from 'next/server';
import { requireUser, isAdminUser } from '../../../../lib/currentUser';
import { errorResponse } from '../../../../lib/http';
import { isConfigured } from '../../../../lib/openrouter';

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({
      email: user.email,
      isAdmin: isAdminUser(user),
      aiConnected: isConfigured(),
      placesConnected: Boolean(process.env.GOOGLE_PLACES_API_KEY),
    });
  } catch (error) {
    return errorResponse(error, 'Unable to load your account.');
  }
}
