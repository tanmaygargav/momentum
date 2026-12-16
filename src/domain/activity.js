/**
 * Import boundary for activity records.
 * Keep this module free of database and framework concerns so it can be used by
 * CSV imports, file parsers, and the future Strava adapter consistently.
 */

const SPORTS = new Set([
  'Running',
  'Cycling',
  'Gym',
  'Swimming',
  'Badminton',
  'Hiking',
  'Other',
]);

const MAX_TITLE_LENGTH = 160;

function text(value, field) {
  if (typeof value !== 'string') throw new TypeError(`${field} must be text`);
  const result = value.trim();
  if (!result || result.length > MAX_TITLE_LENGTH || /[<>]/.test(result)) {
    throw new RangeError(`${field} must contain 1–${MAX_TITLE_LENGTH} characters`);
  }
  return result;
}

function positiveNumber(value, field) {
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0) throw new RangeError(`${field} must be a non-negative number`);
  return result;
}

function sourceId(value) {
  const result = text(String(value), 'sourceActivityId');
  if (!/^[A-Za-z0-9:_-]{1,120}$/.test(result)) throw new RangeError('sourceActivityId contains unsupported characters');
  return result;
}

export function normalizeActivity(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('activity must be an object');
  const sport = text(String(input.sport ?? 'Other'), 'sport');
  if (!SPORTS.has(sport)) throw new RangeError(`unsupported sport: ${sport}`);
  const startedAt = new Date(input.startedAt);
  if (Number.isNaN(startedAt.getTime())) throw new RangeError('startedAt must be a valid date');
  return Object.freeze({
    source: text(String(input.source ?? 'import'), 'source'),
    sourceActivityId: sourceId(input.sourceActivityId),
    sport,
    title: text(input.title, 'title'),
    startedAt: startedAt.toISOString(),
    distanceMeters: positiveNumber(input.distanceMeters ?? 0, 'distanceMeters'),
    movingTimeSeconds: positiveNumber(input.movingTimeSeconds ?? 0, 'movingTimeSeconds'),
    elevationGainMeters: positiveNumber(input.elevationGainMeters ?? 0, 'elevationGainMeters'),
    averageHeartRate: input.averageHeartRate == null ? null : positiveNumber(input.averageHeartRate, 'averageHeartRate'),
    averageSpeedMps: input.averageSpeedMps == null ? null : positiveNumber(input.averageSpeedMps, 'averageSpeedMps'),
  });
}

export function mergeActivities(existing, incoming) {
  if (!Array.isArray(existing) || !Array.isArray(incoming)) throw new TypeError('activity collections must be arrays');
  const merged = new Map(existing.map(activity => {
    const normalized = normalizeActivity(activity);
    return [`${normalized.source}:${normalized.sourceActivityId}`, normalized];
  }));
  let added = 0;
  let updated = 0;
  for (const activity of incoming) {
    const normalized = normalizeActivity(activity);
    const key = `${normalized.source}:${normalized.sourceActivityId}`;
    if (merged.has(key)) updated += 1;
    else added += 1;
    merged.set(key, normalized);
  }
  return { activities: [...merged.values()], added, updated };
}

