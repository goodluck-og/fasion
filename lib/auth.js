import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const TOKEN_NAME = 'fitcheck_token';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Please define JWT_SECRET in .env.local');
  return secret;
}

export function createAuthToken(userId) {
  return jwt.sign({ userId }, getJwtSecret(), { expiresIn: '7d' });
}

export function setAuthCookie(response, token) {
  response.cookies.set(TOKEN_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(TOKEN_NAME, '', { httpOnly: true, expires: new Date(0), path: '/' });
  return response;
}

export function getAuthenticatedUserId() {
  const token = cookies().get(TOKEN_NAME)?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, getJwtSecret()).userId;
  } catch {
    return null;
  }
}