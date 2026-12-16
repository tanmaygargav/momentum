import { mergeActivities, normalizeActivity } from './activity.js';

const REQUIRED_COLUMN_GROUPS = [['id', 'Activity ID'], ['type', 'Activity Type', 'Type'], ['name', 'Activity Name'], ['start_date_local', 'Activity Date', 'Start Time']];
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
  ['VirtualRun', 'Running'],
  ['MountainBikeRide', 'Cycling'],
  ['EBikeRide', 'Cycling'],
  ['RockClimbing', 'Hiking'],
  ['Elliptical', 'Gym'],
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

function splitCsvRecords(csv) {
  const records = [];
  let record = '';
  let quoted = false;
  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];
    const next = csv[index + 1];
    if (character === '"' && quoted && next === '"') {
      record += '""';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
      record += character;
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && next === '\n') index += 1;
      if (record.trim()) records.push(record);
      record = '';
    } else {
      record += character;
    }
  }
  if (quoted) throw new SyntaxError('unterminated quoted field');
  if (record.trim()) records.push(record);
  return records;
}

function rowsFromCsv(csv) {
  if (typeof csv !== 'string') throw new TypeError('CSV input must be text');
  if (new TextEncoder().encode(csv).byteLength > MAX_CSV_BYTES) throw new RangeError('CSV file exceeds the 10 MB limit');
  const lines = splitCsvRecords(csv);
  if (!lines.length) throw new SyntaxError('CSV file is empty');
  const headers = parseCsvLine(lines[0]).map(header => header.trim());
  const missing = REQUIRED_COLUMN_GROUPS.filter(group => !group.some(column => headers.includes(column))).map(group => group[0]);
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

function stravaDistanceMeters(value) {
  const distance = numberOrZero(value);
  return distance > 100 ? distance : distance * 1000;
}

function value(row, ...names) {
  for (const name of names) {
    if (row.values[name] !== undefined && row.values[name] !== '') return row.values[name];
  }
  return '';
}

export function parseStravaActivitiesCsv(csv) {
  const rows = rowsFromCsv(csv);
  const valid = [];
  const errors = [];
  for (const row of rows) {
    try {
      const activity = normalizeActivity({
        source: 'strava-csv',
        sourceActivityId: value(row, 'id', 'Activity ID'),
        sport: SPORT_NAMES.get(value(row, 'type', 'Activity Type', 'Type')) ?? (value(row, 'type', 'Activity Type', 'Type') || 'Other'),
        title: value(row, 'name', 'Activity Name'),
        startedAt: value(row, 'start_date_local', 'Start Time', 'Activity Date'),
        distanceMeters: value(row, 'distance') === '' ? stravaDistanceMeters(value(row, 'Distance')) : numberOrZero(value(row, 'distance')),
        movingTimeSeconds: numberOrZero(value(row, 'moving_time', 'Moving Time')),
        elevationGainMeters: numberOrZero(value(row, 'total_elevation_gain', 'Elevation Gain')),
        averageHeartRate: value(row, 'average_heartrate', 'Average Heart Rate') === '' ? null : numberOrZero(value(row, 'average_heartrate', 'Average Heart Rate')),
        averageSpeedMps: value(row, 'average_speed', 'Average Speed') === '' ? null : numberOrZero(value(row, 'average_speed', 'Average Speed')),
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

