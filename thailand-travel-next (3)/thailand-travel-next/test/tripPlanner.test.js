const test = require('node:test');
const assert = require('node:assert/strict');
const { distanceKm, buildDynamicTrip } = require('../services/tripPlanner');

test('distanceKm returns zero for identical points', () => {
  assert.equal(distanceKm({ latitude: 13.75, longitude: 100.5 }, { latitude: 13.75, longitude: 100.5 }), 0);
});

test('dynamic trip ignores closed and far places', () => {
  const start = { id: 1, latitude: 13.75, longitude: 100.5, category_id: 1, status: 'open' };
  const result = buildDynamicTrip(start, [
    start,
    { id: 2, latitude: 13.76, longitude: 100.51, category_id: 2, status: 'open' },
    { id: 3, latitude: 13.77, longitude: 100.52, category_id: 3, status: 'closed' },
    { id: 4, latitude: 18.78, longitude: 98.98, category_id: 4, status: 'open' }
  ], { radiusKm: 20, timeWindow: 'morning' });
  assert.deepEqual(result.stops.map((p) => p.id), [1, 2]);
});
