import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'stride_token';
const DEVICE_COOKIE_NAME = 'stride_device';
const DEVICE_AUDIENCE = 'stride-known-device';
const DAY_MS = 24 * 60 * 60 * 1000;

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return secret;
}

export function generateToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, version: user.sessionVersion },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

// Lax keeps other websites from using the cookie. The shop and the API share one address through
// the /api forwarding in client/vercel.json, so sign-in does not need a cross-site cookie.
function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, { ...cookieOptions(), maxAge: 7 * DAY_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions());
}

/** Remembers a browser that has signed in to this account. It never signs anyone in by itself. */
export function setDeviceCookie(res, email) {
  const token = jwt.sign({ email, device: crypto.randomUUID() }, getJwtSecret(), {
    audience: DEVICE_AUDIENCE,
    expiresIn: '180d',
  });
  res.cookie(DEVICE_COOKIE_NAME, token, { ...cookieOptions(), maxAge: 180 * DAY_MS });
}

/** Returns the ID of a browser that has signed in to this account before, or null. */
export function getKnownDevice(req, email) {
  try {
    const decoded = jwt.verify(req.cookies?.[DEVICE_COOKIE_NAME], getJwtSecret(), {
      audience: DEVICE_AUDIENCE,
    });
    return decoded.email === email ? decoded.device : null;
  } catch {
    return null;
  }
}
