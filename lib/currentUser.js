import { getAuthenticatedUserId } from './auth';
import { connectDB } from './mongodb';
import { HttpError } from './security';
import User from '../models/User';

export async function requireUser() {
  const userId = await getAuthenticatedUserId();
  if (userId) await connectDB();
  const user = userId ? await User.findById(userId) : null;
  if (!user) throw new HttpError(401, 'Authentication required.');
  return user;
}

// An admin is either role==='admin' on the account, or an email listed in
// ADMIN_EMAILS. The env list lets the founder be admin without a DB migration.
export function isAdminUser(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const admins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes((user.email || '').toLowerCase());
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdminUser(user)) throw new HttpError(403, 'Admins only.');
  return user;
}
