import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createAuthToken, setAuthCookie } from '../../../../lib/auth';
import { isAdminUser } from '../../../../lib/currentUser';
import { errorResponse } from '../../../../lib/http';
import { connectDB } from '../../../../lib/mongodb';
import { limitAuth } from '../../../../lib/rateLimit';
import { HttpError, checkOrigin, readJson, sanitizeProfile } from '../../../../lib/security';
import User from '../../../../models/User';

export async function POST(request) {
  try {
    checkOrigin(request);
    const { email, password, profile } = await readJson(request);
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || typeof password !== 'string' || password.length < 8 || password.length > 72) {
      throw new HttpError(400, 'Use a valid email and a password of 8 to 72 characters.');
    }
    await limitAuth(request, normalizedEmail);

    const profiles = profile ? [sanitizeProfile(profile)] : [];
    await connectDB();
    if (await User.exists({ email: normalizedEmail })) throw new HttpError(409, 'An account already exists for that email.');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email: normalizedEmail, passwordHash, profiles });
    const response = NextResponse.json({ email: user.email, profiles: user.profiles, isAdmin: isAdminUser(user) });
    return setAuthCookie(response, createAuthToken(user.id));
  } catch (error) {
    return errorResponse(error, 'Unable to create the account.');
  }
}
