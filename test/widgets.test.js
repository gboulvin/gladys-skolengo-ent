import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { refreshData, resetState } from '../src/sync.js';
import { SCHOOL_OVERVIEW_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { CONFIG, NOW, fakeClientFactory, homework, lesson } from './helpers.js';

const widget = WIDGETS[SCHOOL_OVERVIEW_WIDGET];
let gladys;

const get = (config = CONFIG, language = 'en') =>
  widget.get(gladys, { settings: {}, language, units: 'metric', config });

beforeEach(() => {
  resetState();
  gladys = createFakeGladys({ config: CONFIG });
});

test('the unconfigured content is valid', async () => {
  const content = await get(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the content with data is rendered exactly as sent', async () => {
  const factory = fakeClientFactory({
    lessons: [lesson('1', '2026-12-02T09:00:00Z')],
    homework: [
      homework('h1', '2026-12-02T12:00:00Z'),
      homework('h2', '2026-12-05T00:00:00Z', { title: 'x'.repeat(100) }),
    ],
  });
  await refreshData(gladys, CONFIG, { clientFactory: factory, now: NOW });
  const content = await get(CONFIG, 'fr');
  assert.deepEqual(validateWidgetContent(content), []);
  const list = content.components.find((c) => c.type === 'card-list');
  assert.equal(list.items.length, 2);
});

test('the live tiles reference published features', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, CONFIG).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await get()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 2);
  for (const tile of tiles) {
    assert.ok(ids.has(tile.device_feature));
  }
});

test('the refresh button refreshes and answers a toast in four languages', async () => {
  const button = (await get()).components.find((c) => c.type === 'button');
  let refreshed = 0;
  const toast = await widget.action(gladys, {
    actionKey: button.action.key,
    params: {},
    config: CONFIG,
    refresh: async () => {
      refreshed += 1;
    },
  });
  assert.equal(refreshed, 1);
  assert.ok(toast.en && toast.fr && toast.de && toast.es);
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config: CONFIG }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
