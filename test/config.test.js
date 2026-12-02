import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig } from '../src/config.js';

test('normalizeConfig applies the defaults', () => {
  const config = normalizeConfig();
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    assert.equal(config[key], value);
  }
  assert.equal(isConfigured(config), false);
});

test('normalizeConfig forces types, trims and clamps', () => {
  const config = normalizeConfig({
    student_id: ' 42 ',
    poll_frequency: '10',
    days_ahead: '400',
    timezone: '',
    refresh_token_current: 'kept',
  });
  assert.equal(config.student_id, '42');
  assert.equal(config.poll_frequency, 300);
  assert.equal(config.days_ahead, 60);
  assert.equal(config.timezone, DEFAULT_CONFIG.timezone);
  assert.equal(config.refresh_token_current, 'kept');
});

test('isConfigured needs the discovery url, client, token and student', () => {
  const full = {
    oidc_well_known_url: 'https://ent.example/.well-known/openid-configuration',
    client_id: 'app',
    refresh_token: 'r',
    student_id: '1',
  };
  assert.equal(isConfigured(normalizeConfig(full)), true);
  assert.equal(isConfigured(normalizeConfig({ ...full, student_id: '' })), false);
});
