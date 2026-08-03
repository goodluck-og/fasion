import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createAuthToken, setAuthCookie } from '../../../../lib/auth';
import { connectToDatabase } from '../../../../lib/db';
import User from '../../../../models/User';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    await connectToDatabase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const response = NextResponse.json({ email: user.email, profiles: user.profiles });
    return setAuthCookie(response, createAuthToken(user.id));
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Unable to log in.' }, { status: 500 });
  }
}