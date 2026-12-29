import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/currentUser';
import { errorResponse } from '../../../../lib/http';
import { HttpError, checkOrigin, readJson, sanitizeProfile } from '../../../../lib/security';

// Profiles are looked up inside the signed-in user's own record, so one account
// can never reach another's.
async function ownProfile(params) {
  const user = await requireUser();
  const profile = user.profiles.id((await params).id);
  if (!profile) throw new HttpError(404, 'Profile not found.');
  return { user, profile };
}

export async function PUT(request, { params }) {
  try {
    checkOrigin(request);
    const { user, profile } = await ownProfile(params);
    profile.set(sanitizeProfile(await readJson(request)));
    await user.save();
    return NextResponse.json({ profile });
  } catch (error) {
    return errorResponse(error, 'Unable to update profile.');
  }
}

export async function DELETE(request, { params }) {
  try {
    checkOrigin(request);
    const { user, profile } = await ownProfile(params);
    profile.deleteOne();
    await user.save();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error, 'Unable to delete profile.');
  }
}
