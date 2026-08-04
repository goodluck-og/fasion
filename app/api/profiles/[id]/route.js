import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '../../../../lib/auth';
import { connectDB } from '../../../../lib/mongodb';
import User from '../../../../models/User';

// EDIT HERE: mirror any new fields you add to models/User.js profileSchema here
const PROFILE_FIELDS = ['name', 'height', 'chest', 'waist', 'hip', 'shoulder', 'bust', 'gender', 'modelVariant'];

async function currentUser() {
  const userId = getAuthenticatedUserId();
  if (!userId) return null;
  await connectDB();
  return User.findById(userId);
}

export async function PUT(request, { params }) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const profile = user.profiles.id(params.id);
    if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
    const updates = await request.json();
    PROFILE_FIELDS.forEach((field) => {
      if (updates[field] !== undefined) profile[field] = updates[field];
    });
    await user.save();
    return NextResponse.json({ profile });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unable to update profile.' }, { status: 400 });
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const profile = user.profiles.id(params.id);
    if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
    profile.deleteOne();
    await user.save();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unable to delete profile.' }, { status: 500 });
  }
}