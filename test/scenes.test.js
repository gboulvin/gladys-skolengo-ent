import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { summarize } from '../src/skolengo.js';
import { CONFIG, NOW, homework, lesson } from './helpers.js';

test('refresh_data reads without events and returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  gladys.onSceneAction('refresh_data', () =>
    SCENE_ACTIONS.refresh_data(gladys, {
      config: CONFIG,
      refresh: async (g, c, options) => {
        assert.deepEqual(options, { emitEvents: false });
        return summarize({
          lessons: [lesson('1', '2026-12-02T09:00:00Z')],
          homework: [homework('h', '2026-12-04T00:00:00Z')],
          now: NOW,
          timeZone: 'UTC',
        });
      },
    }),
  );
  const ack = await gladys.fake.sceneAction('refresh_data', {});
  assert.deepEqual(ack, {
    success: true,
    data: { outputs: { pending_homework: 1, lessons_today: 1, cancelled_today: 0 } },
  });
});
