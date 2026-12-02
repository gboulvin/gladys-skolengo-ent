import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import { describeHomework, describeLesson } from '../src/devices/student.js';
import { CONFIG, homework, lesson } from './helpers.js';

const gladys = createFakeGladys();

test('no device is published before the student id is configured', () => {
  assert.deepEqual(buildDiscoveredDevices(gladys, { ...CONFIG, student_id: '' }), []);
});

test('the device is keyed on the student id and its features are complete', async () => {
  const [device] = buildDiscoveredDevices(gladys, CONFIG);
  assert.equal(device.external_id, gladys.externalIds('student', 'stu-1').device);
  for (const feature of device.features) {
    assert.ok(feature.name);
    assert.equal(typeof feature.min, 'number');
    assert.equal(typeof feature.max, 'number');
    assert.equal(feature.read_only, true);
    assert.equal(feature.has_feedback, false);
  }
  // The fake Gladys applies the checks of the core.
  await gladys.publishDiscoveredDevices([device]);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('texts are short and readable', () => {
  assert.equal(describeLesson(null, 'UTC'), '-');
  assert.equal(describeLesson(lesson('1', '2026-12-02T08:00:00Z'), 'UTC'), '08:00 Maths (B12)');
  assert.equal(
    describeHomework(homework('1', '2026-12-04T00:00:00Z')),
    '2026-12-04 Maths: Exercises 1',
  );
  assert.ok(
    describeHomework(homework('1', '2026-12-04T00:00:00Z', { title: 'x'.repeat(500) })).length <=
      200,
  );
});

test('the poller skips the polls inside the user interval', async () => {
  const [device] = buildDiscoveredDevices(gladys, CONFIG);
  let reads = 0;
  const poll = createPoller(async () => {
    reads += 1;
  });
  assert.equal(await poll(gladys, device, CONFIG), true);
  assert.equal(await poll(gladys, device, CONFIG), false);
  assert.equal(await poll(gladys, { external_id: 'other' }, CONFIG), false);
  assert.equal(reads, 1);
});

test('a failed read is retried at the next poll', async () => {
  const [device] = buildDiscoveredDevices(gladys, CONFIG);
  let fail = true;
  const poll = createPoller(async () => {
    if (fail) {
      throw new Error('down');
    }
  });
  await assert.rejects(poll(gladys, device, CONFIG), /down/);
  fail = false;
  assert.equal(await poll(gladys, device, CONFIG), true);
});
