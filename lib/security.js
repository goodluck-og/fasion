export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const MAX_BODY_CHARS = 10_000;
const PLACEHOLDER_SECRET = 'fitcheck-dev-secret-change-me';

export async function readJson(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) throw new HttpError(400, 'Request is too large.');
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Request body must be JSON.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Request body must be an object.');
  return value;
}

// Browsers send Origin on every cross-site write, so a mismatch means another site is calling.
export function checkOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  let originHost = null;
  try {
    originHost = new URL(origin).host;
  } catch {}
  if (originHost !== host) throw new HttpError(403, 'Request blocked.');
}

// Same limits as models/User.js.
const RANGES = {
  height: [100, 240],
  chest: [40, 200],
  waist: [35, 200],
  hip: [40, 220],
  shoulder: [20, 90],
  bust: [50, 200],
};

export function sanitizeProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Invalid profile.');
  const out = {};
  if (value.name !== undefined) {
    const name = typeof value.name === 'string' ? value.name.trim() : '';
    if (!name || name.length > 60) throw new HttpError(400, 'Profile name must be 1 to 60 characters.');
    out.name = name;
  }
  for (const [field, [min, max]] of Object.entries(RANGES)) {
    if (value[field] === undefined || value[field] === null) continue;
    const number = Number(value[field]);
    if (!Number.isFinite(number) || number < min || number > max) throw new HttpError(400, `${field} must be between ${min} and ${max} cm.`);
    out[field] = number;
  }
  if (value.gender !== undefined) {
    if (!['male', 'female'].includes(value.gender)) throw new HttpError(400, 'Invalid body type.');
    out.gender = value.gender;
  }
  if (typeof value.modelVariant === 'string') out.modelVariant = value.modelVariant.slice(0, 30);
  return out;
}

export function requireSecret(env) {
  const secret = env.JWT_SECRET;
  if (!secret) throw new Error('Please define JWT_SECRET in .env.local');
  if (env.NODE_ENV === 'production' && (secret === PLACEHOLDER_SECRET || secret.length < 32)) {
    throw new Error('JWT_SECRET must be a random value of at least 32 characters in production.');
  }
  return secret;
}
