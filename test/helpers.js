// Shared fixtures: a configured integration and a fake Skolengo client.
import { normalizeConfig } from '../src/config.js';

export const CONFIG = normalizeConfig({
  oidc_well_known_url: 'https://ent.example/.well-known/openid-configuration',
  client_id: 'app',
  refresh_token: 'refresh-1',
  student_id: 'stu-1',
});

export const NOW = new Date('2026-12-02T08:00:00Z');

export const lesson = (id, start, extra = {}) => ({
  id,
  title: `Lesson ${id}`,
  subject: 'Maths',
  start,
  end: new Date(Date.parse(start) + 3_600_000).toISOString(),
  location: 'B12',
  cancelled: false,
  ...extra,
});

export const homework = (id, due, extra = {}) => ({
  id,
  title: `Exercises ${id}`,
  subject: 'Maths',
  due,
  done: false,
  ...extra,
});

/** A clientFactory whose data can be changed between two refreshes. */
export function fakeClientFactory(data) {
  const factory = (config, options) => {
    factory.calls.push({ config, options });
    return {
      getLessons: async () => data.lessons,
      getHomework: async () => data.homework,
    };
  };
  factory.calls = [];
  return factory;
}
