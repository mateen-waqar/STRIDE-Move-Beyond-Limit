import StoreSettings from '../models/StoreSettings.js';

/**
 * Returns the saved store settings, or the schema defaults when none are saved yet.
 */
export async function getStoreSettings() {
  const settings = await StoreSettings.findOne({ key: 'store' });
  return settings || new StoreSettings();
}
