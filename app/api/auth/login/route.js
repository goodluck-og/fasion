import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createAuthToken, setAuthCookie } from '../../../../lib/auth';
import { isAdminUser } from '../../../../lib/currentUser';
import { errorResponse } from '../../../../lib/http';
import { connectDB } from '../../../../lib/mongodb';
import { limitAuth } from '../../../../lib/rateLimit';
import { HttpError, checkOrigin, readJson } from '../../../../lib/security';
import User from '../../../../models/User';

// Compared against when the account does not exist, so both cases take as long.
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 12);

export async function POST(request) {
  try {
    checkOrigin(request);
    const { email, password } = await readJson(request);
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    await limitAuth(request, normalizedEmail);

    await connectDB();
    const user = await User.findOne({ email: normalizedEmail });
    const matches = typeof password === 'string' && (await bcrypt.compare(password.slice(0, 72), user?.passwordHash || DUMMY_HASH));
    if (!user || !matches) throw new HttpError(401, 'Invalid email or password.');

    const response = NextResponse.json({ email: user.email, profiles: user.profiles, isAdmin: isAdminUser(user) });
    return setAuthCookie(response, createAuthToken(user.id));
  } catch (error) {
    return errorResponse(error, 'Unable to log in.');
  }
}
