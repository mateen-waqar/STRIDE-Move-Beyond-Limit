// Days and months are counted in Pakistan time (UTC+5, no daylight saving),
// so an order placed at 1 AM in Karachi lands on the right day.
export const STORE_TIMEZONE = 'Asia/Karachi';
const STORE_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const ANALYTICS_RANGES = {
  '7d': { days: 7, bucketDays: 1 },
  '30d': { days: 30, bucketDays: 1 },
  '12w': { days: 84, bucketDays: 7 },
  '12m': { months: 12 },
};

export const DEFAULT_ANALYTICS_RANGE = '30d';

const toDayKey = (localMs) => new Date(localMs).toISOString().slice(0, 10);

/** The moment a YYYY-MM-DD day (plus `addDays`) begins in Pakistan, or null if it is not a date. */
export function startOfStoreDay(dayKey, addDays = 0) {
  const dayMs = Date.parse(`${dayKey}T00:00:00Z`);
  return Number.isNaN(dayMs) ? null : new Date(dayMs + addDays * DAY_MS - STORE_OFFSET_MS);
}

/**
 * Builds the reporting window, the equally long window before it (cut off at the
 * same point in time, so a part-finished day compares fairly), and empty buckets.
 */
export function buildAnalyticsRange(rangeKey, now = new Date()) {
  const config = ANALYTICS_RANGES[rangeKey];
  const localNow = new Date(now.getTime() + STORE_OFFSET_MS);
  const year = localNow.getUTCFullYear();
  const month = localNow.getUTCMonth();
  const todayMs = Date.UTC(year, month, localNow.getUTCDate());

  if (config.months) {
    const startMs = Date.UTC(year, month - (config.months - 1), 1);
    const previousStartMs = Date.UTC(year, month - (config.months * 2 - 1), 1);
    const previousMonthStartMs = Date.UTC(year, month - config.months, 1);
    const elapsedThisMonth = localNow.getTime() - Date.UTC(year, month, 1);
    const buckets = Array.from({ length: config.months }, (_, i) =>
      toDayKey(Date.UTC(year, month - (config.months - 1) + i, 1))
    );
    return {
      unit: 'month',
      start: new Date(startMs - STORE_OFFSET_MS),
      end: now,
      previousStart: new Date(previousStartMs - STORE_OFFSET_MS),
      previousEnd: new Date(
        Math.min(previousMonthStartMs + elapsedThisMonth, startMs) - STORE_OFFSET_MS
      ),
      buckets,
      bucketFor: (dayKey) => `${dayKey.slice(0, 7)}-01`,
    };
  }

  const { days, bucketDays } = config;
  const startMs = todayMs - (days - 1) * DAY_MS;
  const buckets = Array.from({ length: days / bucketDays }, (_, i) =>
    toDayKey(startMs + i * bucketDays * DAY_MS)
  );
  return {
    unit: bucketDays === 1 ? 'day' : 'week',
    start: new Date(startMs - STORE_OFFSET_MS),
    end: now,
    previousStart: new Date(startMs - days * DAY_MS - STORE_OFFSET_MS),
    previousEnd: new Date(now.getTime() - days * DAY_MS),
    buckets,
    bucketFor: (dayKey) => {
      const dayIndex = Math.round((Date.parse(`${dayKey}T00:00:00Z`) - startMs) / DAY_MS);
      return buckets[Math.floor(dayIndex / bucketDays)];
    },
  };
}
