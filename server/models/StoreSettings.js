import mongoose from 'mongoose';
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '../utils/pricing.js';

// Single-document collection: the store always uses the record with key "store".
const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'store',
      unique: true,
      immutable: true,
    },
    shippingFee: {
      type: Number,
      min: 0,
      default: STANDARD_SHIPPING_FEE,
    },
    freeShippingThreshold: {
      type: Number,
      min: 0,
      default: FREE_SHIPPING_THRESHOLD,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
    },
    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    supportPhone: {
      type: String,
      trim: true,
      default: '',
    },
    // Set once utils/applyThriftCatalog.js has run, so it never runs again
    thriftCatalogApplied: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);

export default StoreSettings;
