import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../lib/currentUser';
import { errorResponse } from '../../../../lib/http';
import { HttpError, checkOrigin, readJson } from '../../../../lib/security';
import { searchPlaces } from '../../../../lib/places';
import { LEAD_CATEGORIES } from '../../../../lib/acquisition';

// Returns candidate businesses for the admin to review, NOT saved leads.
// The admin picks which to import — a human stays in the loop.
export async function POST(request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    const { query, category } = await readJson(request);
    if (typeof query !== 'string' || query.trim().length < 3) throw new HttpError(400, 'Enter a search like "menswear designer Lagos".');
    const cat = LEAD_CATEGORIES.includes(category) ? category : 'other';
    const candidates = (await searchPlaces(query.trim(), { max: 20 })).map((c) => ({ ...c, category: cat }));
    return NextResponse.json({ candidates });
  } catch (error) {
    return errorResponse(error, 'Unable to search for businesses.');
  }
}
