import assert from 'node:assert/strict';
import { importStravaActivitiesCsv, parseStravaActivitiesCsv } from '../src/domain/csv-import.js';

const csv = [
  'id,type,name,start_date_local,distance,moving_time,total_elevation_gain,average_heartrate,average_speed',
  '101,Run,"Morning, miles",2026-12-16T06:30:00Z,5000,1680,22,148,2.98',
  '102,Ride,Commute,2026-12-15T08:00:00Z,12000,2400,40,,5',
  'broken,Run,,not-a-date,5000,1,2,140,2',
].join('\n');

const parsed = parseStravaActivitiesCsv(csv);
assert.equal(parsed.totalRows, 3);
assert.equal(parsed.activities.length, 2);
assert.equal(parsed.errors.length, 1);
assert.equal(parsed.activities[0].title, 'Morning, miles');
assert.equal(parsed.activities[1].averageHeartRate, null);

const imported = importStravaActivitiesCsv(csv, [parsed.activities[0]]);
assert.equal(imported.updated, 1);
assert.equal(imported.added, 1);
assert.equal(imported.activities.length, 2);

assert.throws(() => parseStravaActivitiesCsv('id,type\n1,Run'), /missing required columns/);
assert.throws(() => parseStravaActivitiesCsv(''), /empty/);

const stravaExport = [
  'Activity ID,Activity Date,Activity Name,Activity Type,Moving Time,Distance,Elevation Gain,Average Heart Rate',
  '9001,"Dec 16, 2026, 12:18:54 PM",Morning run,Run,1325.0,3540.6,17.8,148',
].join('\n');
const parsedStravaExport = parseStravaActivitiesCsv(stravaExport);
assert.equal(parsedStravaExport.errors.length, 0);
assert.equal(parsedStravaExport.activities[0].sport, 'Running');
assert.equal(parsedStravaExport.activities[0].distanceMeters, 3540.6);

console.log('CSV import checks passed.');

