import { NextResponse } from 'next/server';
import { requireUser, isAdminUser } from '../../../lib/currentUser';
import { errorResponse } from '../../../lib/http';
import { HttpError, checkOrigin, readJson, sanitizeProfile } from '../../../lib/security';

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ email: user.email, profiles: user.profiles, isAdmin: isAdminUser(user) });
  } catch (error) {
    return errorResponse(error, 'Unable to load profiles.');
  }
}

export async function POST(request) {
  try {
    checkOrigin(request);
    const user = await requireUser();
    if (user.profiles.length >= 3) throw new HttpError(400, 'You can save up to three body profiles.');
    user.profiles.push(sanitizeProfile(await readJson(request)));
    await user.save();
    return NextResponse.json({ profile: user.profiles.at(-1) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'Unable to save profile.');
  }
}
