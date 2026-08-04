import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '../../../lib/auth';
import { connectDB } from '../../../lib/mongodb';
import User from '../../../models/User';

// EDIT HERE: when you add new fields to models/User.js profileSchema, add
// them to this list so the API reads/writes them correctly.
const PROFILE_FIELDS = ['name', 'height', 'chest', 'waist', 'hip', 'shoulder', 'bust', 'gender', 'modelVariant'];

function profilePayload(value) {
  return Object.fromEntries(PROFILE_FIELDS.map((field) => [field, value[field]]));
}

async function currentUser() {
  const userId = getAuthenticatedUserId();
  if (!userId) return null;
  await connectDB();
  return User.findById(userId);
}

export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    return NextResponse.json({ email: user.email, profiles: user.profiles });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unable to load profiles.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    if (user.profiles.length >= 3) return NextResponse.json({ error: 'You can save up to three body profiles.' }, { status: 400 });

    const profile = profilePayload(await request.json());
    user.profiles.push(profile);
    await user.save();
    return NextResponse.json({ profile: user.profiles.at(-1) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unable to save profile.' }, { status: 400 });
  }
}