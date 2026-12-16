import { mergeActivities, normalizeActivity } from './activity.js';

const REQUIRED_COLUMNS = ['id', 'type', 'name', 'start_date_local'];
const MAX_CSV_BYTES = 10 * 1024 * 1024;
const SPORT_NAMES = new Map([
  ['Run', 'Running'],
  ['Ride', 'Cycling'],
  ['VirtualRide', 'Cycling'],
  ['WeightTraining', 'Gym'],
  ['Workout', 'Gym'],
  ['Swim', 'Swimming'],
  ['Hike', 'Hiking'],
  ['Walk', 'Hiking'],
]);

function parseCsvLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const next = line[index + 1];
    if (character === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += character;
    }
  }
  if (quoted) throw new SyntaxError('unterminated quoted field');
  cells.push(cell);
  return cells;
}

function rowsFromCsv(csv) {
  if (typeof csv !== 'string') throw new TypeError('CSV input must be text');
  if (new TextEncoder().encode(csv).byteLength > MAX_CSV_BYTES) throw new RangeError('CSV file exceeds the 10 MB limit');
  const lines = csv.split(/\r?\n/).filter(line => line.trim());
  if (!lines.length) throw new SyntaxError('CSV file is empty');
  const headers = parseCsvLine(lines[0]).map(header => header.trim());
  const missing = REQUIRED_COLUMNS.filter(column => !headers.includes(column));
  if (missing.length) throw new SyntaxError(`CSV is missing required columns: ${missing.join(', ')}`);
  return lines.slice(1).map((line, rowIndex) => {
    const values = parseCsvLine(line);
    return {
      rowNumber: rowIndex + 2,
      values: Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])),
    };
  });
}

function numberOrZero(value) {
  return value === '' ? 0 : Number(value);
}

export function parseStravaActivitiesCsv(csv) {
  const rows = rowsFromCsv(csv);
  const valid = [];
  const errors = [];
  for (const row of rows) {
    try {
      const activity = normalizeActivity({
        source: 'strava-csv',
        sourceActivityId: row.values.id,
        sport: SPORT_NAMES.get(row.values.type) ?? (row.values.type || 'Other'),
        title: row.values.name,
        startedAt: row.values.start_date_local,
        distanceMeters: numberOrZero(row.values.distance),
        movingTimeSeconds: numberOrZero(row.values.moving_time),
        elevationGainMeters: numberOrZero(row.values.total_elevation_gain),
        averageHeartRate: row.values.average_heartrate === '' ? null : numberOrZero(row.values.average_heartrate),
        averageSpeedMps: row.values.average_speed === '' ? null : numberOrZero(row.values.average_speed),
      });
      valid.push(activity);
    } catch (error) {
      errors.push({ rowNumber: row.rowNumber, message: error instanceof Error ? error.message : 'invalid activity row' });
    }
  }
  return { activities: valid, errors, totalRows: rows.length };
}

export function importStravaActivitiesCsv(csv, existingActivities = []) {
  const parsed = parseStravaActivitiesCsv(csv);
  const merged = mergeActivities(existingActivities, parsed.activities);
  return { ...merged, errors: parsed.errors, totalRows: parsed.totalRows };
}

