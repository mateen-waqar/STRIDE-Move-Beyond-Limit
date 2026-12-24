import StoreSettings from '../models/StoreSettings.js';
import { ensureDatabaseConnected } from '../utils/dbCheck.js';
import { getStoreSettings } from '../utils/storeSettings.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d][\d\s()-]{5,19}$/;

const NUMBER_FIELDS = [
  ['shippingFee', 'Standard shipping fee', 1000000],
  ['freeShippingThreshold', 'Free shipping threshold', 100000000],
  ['lowStockThreshold', 'Low-stock threshold', 10000],
];

function formatPublicSettings(settings) {
  return {
    shippingFee: settings.shippingFee,
    freeShippingThreshold: settings.freeShippingThreshold,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
  };
}

function formatSellerSettings(settings) {
  return {
    ...formatPublicSettings(settings),
    lowStockThreshold: settings.lowStockThreshold,
    updatedAt: settings.updatedAt || null,
  };
}

/**
 * GET /api/settings (public values the storefront needs)
 */
export async function getPublicSettings(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const settings = await getStoreSettings();
    res.status(200).json({ success: true, settings: formatPublicSettings(settings) });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/seller/settings
 */
export async function getSellerSettings(req, res, next) {
  try {
    if (!ensureDatabaseConnected(res)) return;
    const settings = await getStoreSettings();
    res.status(200).json({ success: true, settings: formatSellerSettings(settings) });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/seller/settings
 */
export async function updateSellerSettings(req, res, next) {
  try {
    const body = req.body || {};
    const updates = {};

    for (const [key, label, max] of NUMBER_FIELDS) {
      const value = body[key];
      if (!Number.isInteger(value) || value < 0 || value > max) {
        return res.status(400).json({
          success: false,
          message: `${label} must be a whole number between 0 and ${max.toLocaleString('en-US')}.`,
        });
      }
      updates[key] = value;
    }

    const supportEmail = String(body.supportEmail ?? '').trim().toLowerCase();
    if (supportEmail && (supportEmail.length > 254 || !EMAIL_PATTERN.test(supportEmail))) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide a valid support email address.' });
    }
    updates.supportEmail = supportEmail;

    const supportPhone = String(body.supportPhone ?? '').trim();
    if (supportPhone && !PHONE_PATTERN.test(supportPhone)) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide a valid support phone number.' });
    }
    updates.supportPhone = supportPhone;

    if (!ensureDatabaseConnected(res)) return;

    const settings = await StoreSettings.findOneAndUpdate(
      { key: 'store' },
      { $set: updates },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Store settings saved.',
      settings: formatSellerSettings(settings),
    });
  } catch (error) {
    next(error);
  }
}
