import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SkolengoError } from '../src/skolengo.js';
import { featureExternalId, FEATURE } from '../src/devices/student.js';
import { getSnapshot, refreshData, resetState } from '../src/sync.js';
import { CONFIG, NOW, fakeClientFactory, homework, lesson } from './helpers.js';

const data = {
  lessons: [lesson('l1', '2026-12-02T09:00:00Z')],
  homework: [homework('h1', '2026-12-04T00:00:00Z')],
};
let gladys;
let clientFactory;

const refresh = (options = {}) =>
  refreshData(gladys, CONFIG, { clientFactory, now: NOW, ...options });

beforeEach(() => {
  resetState();
  gladys = createFakeGladys({ config: CONFIG });
  clientFactory = fakeClientFactory(data);
  data.lessons = [lesson('l1', '2026-12-02T09:00:00Z')];
  data.homework = [homework('h1', '2026-12-04T00:00:00Z')];
});

test('a refresh publishes the states, the snapshot and the connection status', async () => {
  await refresh();
  const state = (key) => gladys.fake.lastState(featureExternalId(gladys, CONFIG, key));
  assert.equal(state(FEATURE.HOMEWORK_PENDING), 1);
  assert.equal(state(FEATURE.LESSONS_TODAY), 1);
  assert.match(gladys.fake.states.at(-1).text ?? '', /./);
  assert.equal(getSnapshot().pendingHomework.length, 1);
  assert.equal(gladys.fake.connectionStatus?.connected ?? gladys.fake.connectionStatus, true);
  assert.deepEqual(gladys.fake.widgetRefreshes, ['school_overview']);
});

test('the first read seeds silently, the next one fires triggers for what is new', async () => {
  await refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0);
  data.homework.push(homework('h2', '2026-12-06T00:00:00Z'));
  data.lessons[0] = { ...data.lessons[0], cancelled: true };
  await refresh();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key ?? e.event ?? e.trigger),
    ['homework_added', 'lesson_cancelled'],
  );
  await refresh();
  assert.equal(gladys.fake.sceneEvents.length, 2, 'no repeat');
});

test('a read without events leaves the news for the next poll', async () => {
  await refresh();
  data.homework.push(homework('h2', '2026-12-06T00:00:00Z'));
  await refresh({ emitEvents: false });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('a rotated refresh token is stored and reused', async () => {
  await refresh();
  await clientFactory.calls[0].options.onRefreshToken('refresh-2');
  assert.equal(gladys.fake.config.refresh_token_current, 'refresh-2');
  await refresh();
  assert.equal(clientFactory.calls[1].config.refresh_token, 'refresh-2');
});

test('a failure reports the connection down and rejects', async () => {
  clientFactory = () => ({
    getLessons: async () => {
      throw new SkolengoError('no', { auth: true });
    },
    getHomework: async () => [],
  });
  await assert.rejects(refresh(), /no/);
  const status = gladys.fake.connectionStatus;
  assert.equal(status.connected ?? status, false);
});

test('an unconfigured integration refuses to refresh', async () => {
  await assert.rejects(refreshData(gladys, { ...CONFIG, student_id: '' }), /not configured/);
});
