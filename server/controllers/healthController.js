import { getDatabaseStatus } from '../config/db.js';

/**
 * Health-check endpoint handler.
 * Returns service status, runtime info, and current database state.
 */
export function getHealth(req, res) {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'STRIDE API',
    environment: process.env.NODE_ENV || 'development',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      status: getDatabaseStatus(),
    },
  });
}
