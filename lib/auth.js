import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { requireSecret } from './security';

const TOKEN_NAME = 'fitcheck_token';
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
});

export function createAuthToken(userId) {
  return jwt.sign({ userId }, requireSecret(process.env), { expiresIn: '7d', algorithm: 'HS256' });
}

export function setAuthCookie(response, token) {
  response.cookies.set(TOKEN_NAME, token, { ...cookieOptions(), maxAge: 60 * 60 * 24 * 7 });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(TOKEN_NAME, '', { ...cookieOptions(), expires: new Date(0) });
  return response;
}

export async function getAuthenticatedUserId() {
  const token = (await cookies()).get(TOKEN_NAME)?.value;
  if (!token) return null;
  const secret = requireSecret(process.env);
  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] }).userId;
  } catch {
    return null;
  }
}
