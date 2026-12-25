import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { cleanText, ensureDatabaseConnected } from '../utils/dbCheck.js';
import {
  clearAuthCookie,
  generateToken,
  getKnownDevice,
  setAuthCookie,
  setDeviceCookie,
} from '../utils/jwt.js';
import { clearLoginAttempts, countLoginAttempt } from '../utils/loginLimit.js';

// Cost 10, the same as real passwords. It matches none of them.
const UNKNOWN_USER_HASH = bcrypt.hashSync(crypto.randomUUID(), 10);

function formatUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Public registration always creates a customer account.
 */
export async function register(req, res, next) {
  try {
    const { password } = req.body;
    const name = cleanText(req.body.name);
    const email = cleanText(req.body.email).toLowerCase();

    if (!name || !email || !password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      phone: cleanText(req.body.phone),
      role: 'customer',
    });

    const token = generateToken(user);
    setAuthCookie(res, token);
    setDeviceCookie(res, email);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: formatUserResponse(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates both customers and seeded sellers, returning user role.
 */
export async function login(req, res, next) {
  try {
    const { password } = req.body;
    const email = cleanText(req.body.email).toLowerCase();

    if (!email || !password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const deviceId = getKnownDevice(req, email);
    const waitMinutes = await countLoginAttempt(email, deviceId);
    if (waitMinutes > 0) {
      res.set('Retry-After', String(waitMinutes * 60));
      return res.status(429).json({
        success: false,
        message: `Too many wrong passwords. Try again in ${waitMinutes} minute${waitMinutes === 1 ? '' : 's'}.`,
      });
    }

    const user = await User.findOne({ email }).select('+password');

    // An unknown email takes as long as a wrong password, so the time does not give accounts away
    const matches = await bcrypt.compare(password, user?.password || UNKNOWN_USER_HASH);
    if (!user || !matches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    await clearLoginAttempts(email, deviceId);
    const token = generateToken(user);
    setAuthCookie(res, token);
    if (!deviceId) setDeviceCookie(res, email);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 */
export function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

/**
 * GET /api/auth/me
 */
export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: formatUserResponse(req.user),
  });
}
