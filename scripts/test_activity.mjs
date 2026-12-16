import assert from 'node:assert/strict';
import { mergeActivities, normalizeActivity } from '../src/domain/activity.js';

const base = {
  source: 'csv',
  sourceActivityId: '42',
  sport: 'Running',
  title: 'Morning miles',
  startedAt: '2026-12-16T06:30:00Z',
  distanceMeters: '5000',
  movingTimeSeconds: 1680,
  elevationGainMeters: 22,
  averageHeartRate: 148,
};

const normalized = normalizeActivity(base);
assert.equal(normalized.distanceMeters, 5000);
assert.equal(normalized.startedAt, '2026-12-16T06:30:00.000Z');
assert.throws(() => normalizeActivity({ ...base, title: '<script>alert(1)</script>' }), /title/);
assert.throws(() => normalizeActivity({ ...base, sport: 'Unknown sport' }), /unsupported sport/);
assert.throws(() => normalizeActivity({ ...base, distanceMeters: -1 }), /distanceMeters/);

const result = mergeActivities([normalized], [
  { ...base, title: 'Updated morning miles', distanceMeters: 5100 },
  { ...base, sourceActivityId: '43', title: 'Evening reset' },
]);
assert.equal(result.added, 1);
assert.equal(result.updated, 1);
assert.equal(result.activities.length, 2);
assert.equal(result.activities.find(activity => activity.sourceActivityId === '42').title, 'Updated morning miles');

console.log('Activity domain checks passed.');

