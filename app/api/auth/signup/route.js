import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createAuthToken, setAuthCookie } from '../../../../lib/auth';
import { connectToDatabase } from '../../../../lib/db';
import User from '../../../../models/User';

export async function POST(request) {
  try {
    const { email, password, profile } = await request.json();
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail) || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'Use a valid email and a password of at least 8 characters.' }, { status: 400 });
    }

    await connectToDatabase();
    if (await User.exists({ email: normalizedEmail })) {
      return NextResponse.json({ error: 'An account already exists for that email.' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      profiles: profile ? [profile] : [],
    });
    const response = NextResponse.json({ email: user.email, profiles: user.profiles });
    return setAuthCookie(response, createAuthToken(user.id));
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unable to create the account.' }, { status: 500 });
  }
}