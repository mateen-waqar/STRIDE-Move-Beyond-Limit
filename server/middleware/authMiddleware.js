import User from '../models/User.js';
import { ensureDatabaseConnected } from '../utils/dbCheck.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';

export async function protect(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    if (!ensureDatabaseConnected(res)) return;

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);

    // The version goes up when the password changes, which ends every earlier sign-in
    if (!user || (decoded.version ?? 0) !== user.sessionVersion) {
      return res.status(401).json({
        success: false,
        message: 'Session is invalid or user no longer exists.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }
    // A database fault is not a bad sign-in, so it must not sign anyone out
    if (error.name !== 'JsonWebTokenError' && error.name !== 'NotBeforeError') return next(error);
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.',
    });
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to access this resource.',
      });
    }

    next();
  };
}
