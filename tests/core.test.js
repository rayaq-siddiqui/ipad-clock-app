'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../public/js/core');

test('midnight, noon, and analog angles follow the supplied local date', () => {
  const midnight = core.time(new Date(2026, 11, 30, 0, 5), false);
  assert.equal(midnight.digits, '12:05'); assert.equal(midnight.period, 'AM');
  const noon = core.time(new Date(2026, 11, 30, 12, 30), false);
  assert.equal(noon.digits, '12:30'); assert.equal(noon.period, 'PM');
  assert.equal(noon.hourAngle, 15); assert.equal(noon.minuteAngle, 180);
  assert.equal(core.time(new Date(2026, 11, 30, 0, 5), true).digits, '00:05');
});
test('the date is spelled out from the local calendar', () => {
  assert.equal(core.day(new Date(2026, 11, 30, 23, 59)), 'Wednesday, December 30');
  assert.equal(core.day(new Date(2027, 0, 1)), 'Friday, January 1');
});
test('scheduling aligns to the next minute even after a delayed callback', () => {
  for (const n of [0, 59999, 876543210, Date.now()]) {
    const delay = core.minuteDelay(n);
    assert.ok(delay >= 26 && delay <= 60025);
    assert.equal((n + delay) % 60000, 25);
  }
});
test('corrupt stored settings recover to safe defaults', () => {
  assert.deepEqual(core.settings({face: 'bad', interval: -1, hour24: 'true'}), core.defaults);
  assert.equal(core.settings({interval: 30, fade: false}).interval, 30);
  assert.equal(core.settings({fade: false}).fade, false);
});
test('photo sizing bounds both orientations without upscaling', () => {
  assert.deepEqual(core.fittedSize(4000, 3000, 1024), {width: 1024, height: 768});
  assert.deepEqual(core.fittedSize(3000, 4000, 1024), {width: 768, height: 1024});
  assert.deepEqual(core.fittedSize(100, 200, 1024), {width: 100, height: 200});
});
