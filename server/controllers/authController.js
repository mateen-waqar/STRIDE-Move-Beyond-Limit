import mongoose from 'mongoose';
import User from '../models/User.js';
import {
  clearAuthCookie,
  generateToken,
  getKnownDevice,
  setAuthCookie,
  setDeviceCookie,
} from '../utils/jwt.js';
import { clearLoginAttempts, countLoginAttempt } from '../utils/loginLimit.js';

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

function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database is not connected. Configure MONGODB_URI in server/.env.',
    });
    return false;
  }
  return true;
}

/**
 * POST /api/auth/register
 * Public registration always creates a customer account.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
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

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone?.trim() || '',
      role: 'customer',
    });

    const token = generateToken(user);
    setAuthCookie(res, token);
    setDeviceCookie(res, normalizedEmail);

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
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({
        success: false,
        message: firstError,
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
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const normalizedEmail = email.trim().toLowerCase();
    const deviceId = getKnownDevice(req, normalizedEmail);
    const waitMinutes = await countLoginAttempt(normalizedEmail, deviceId);
    if (waitMinutes > 0) {
      res.set('Retry-After', String(waitMinutes * 60));
      return res.status(429).json({
        success: false,
        message: `Too many wrong passwords. Try again in ${waitMinutes} minute${waitMinutes === 1 ? '' : 's'}.`,
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    await clearLoginAttempts(normalizedEmail, deviceId);
    const token = generateToken(user);
    setAuthCookie(res, token);
    if (!deviceId) setDeviceCookie(res, normalizedEmail);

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
