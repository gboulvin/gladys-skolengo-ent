import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SkolengoError,
  createClient,
  dayIn,
  htmlToText,
  parseHomework,
  parseLessons,
  summarize,
} from '../src/skolengo.js';
import { CONFIG, NOW, homework, lesson } from './helpers.js';

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

const AGENDA = {
  data: [{ type: 'agenda', id: 'a1' }],
  included: [
    { type: 'subject', id: 's1', attributes: { label: 'Maths' } },
    {
      type: 'lesson',
      id: 'l2',
      attributes: { title: 'Late', startDateTime: '2026-12-02T10:00:00Z', canceled: true },
      relationships: { subject: { data: { type: 'subject', id: 's1' } } },
    },
    {
      type: 'lesson',
      id: 'l1',
      attributes: {
        title: 'Early',
        startDateTime: '2026-12-02T08:00:00Z',
        endDateTime: '2026-12-02T09:00:00Z',
        location: 'B12',
      },
      relationships: { subject: { data: { type: 'subject', id: 's1' } } },
    },
  ],
};

test('parseLessons sorts by start and reads subject and cancellation', () => {
  const lessons = parseLessons(AGENDA);
  assert.deepEqual(
    lessons.map((l) => [l.id, l.subject, l.cancelled]),
    [
      ['l1', 'Maths', false],
      ['l2', 'Maths', true],
    ],
  );
});

test('parseHomework strips the html and sorts by due date', () => {
  const items = parseHomework({
    data: [
      { id: 'h2', attributes: { html: '<p>B &amp; C</p>', dueDateTime: '2026-12-05T00:00:00Z' } },
      { id: 'h1', attributes: { title: 'A', dueDateTime: '2026-12-03T00:00:00Z', done: true } },
      { id: 'bad', attributes: {} },
    ],
  });
  assert.deepEqual(
    items.map((h) => [h.id, h.title, h.done]),
    [
      ['h1', 'A', true],
      ['h2', 'B & C', false],
    ],
  );
  assert.equal(htmlToText('a<br/>b'), 'a b');
});

test('summarize counts today, cancelled lessons and pending homework', () => {
  const lessons = [
    lesson('1', '2026-12-02T07:00:00Z'),
    lesson('2', '2026-12-02T09:00:00Z', { cancelled: true }),
    lesson('3', '2026-12-02T10:00:00Z'),
    lesson('4', '2026-12-03T08:00:00Z'),
  ];
  const summary = summarize({
    lessons,
    homework: [
      homework('h0', '2026-12-01T00:00:00Z'),
      homework('h1', '2026-12-04T00:00:00Z', { done: true }),
      homework('h2', '2026-12-05T00:00:00Z'),
    ],
    now: NOW,
    timeZone: 'UTC',
  });
  assert.equal(summary.lessonsToday, 2);
  assert.equal(summary.cancelledToday, 1);
  assert.deepEqual(
    summary.pendingHomework.map((h) => h.id),
    ['h2'],
  );
  assert.equal(summary.nextLesson.id, '3', 'a finished or cancelled lesson is not next');
  assert.equal(dayIn('2026-12-02T23:30:00Z', 'Europe/Paris'), '2026-12-03');
});

test('the client trades the refresh token, stores the rotation and reads the API', async () => {
  const requests = [];
  const rotations = [];
  const fetchImpl = async (url, options = {}) => {
    const href = String(url);
    requests.push({ href, options });
    if (href.endsWith('openid-configuration')) {
      return json({ token_endpoint: 'https://ent.example/token' });
    }
    if (href === 'https://ent.example/token') {
      return json({ access_token: 'access', expires_in: 600, refresh_token: 'refresh-2' });
    }
    return json(href.includes('/agendas') ? AGENDA : { data: [] });
  };
  const client = createClient(CONFIG, {
    fetchImpl,
    now: () => NOW.getTime(),
    onRefreshToken: async (token) => rotations.push(token),
  });
  assert.equal((await client.getLessons(NOW, NOW)).length, 2);
  assert.deepEqual(await client.getHomework(NOW, NOW), []);
  assert.deepEqual(rotations, ['refresh-2']);
  const tokenCalls = requests.filter((r) => r.href === 'https://ent.example/token');
  assert.equal(tokenCalls.length, 1, 'the access token is reused');
  assert.match(String(tokenCalls[0].options.body), /refresh_token=refresh-1/);
  const apiCall = requests.find((r) => r.href.includes('/agendas'));
  assert.equal(apiCall.options.headers.Authorization, 'Bearer access');
  assert.match(apiCall.href, /filter%5Bstudent\.id%5D=stu-1/);
});

test('refused credentials are flagged as an auth error', async () => {
  const fetchImpl = async (url) =>
    String(url).endsWith('openid-configuration')
      ? json({ token_endpoint: 'https://ent.example/token' })
      : json({}, 400);
  const client = createClient(CONFIG, { fetchImpl });
  await assert.rejects(
    client.getLessons(NOW, NOW),
    (err) => err instanceof SkolengoError && err.auth,
  );
});

test('a network failure is a retryable error', async () => {
  const client = createClient(CONFIG, {
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  await assert.rejects(
    client.getLessons(NOW, NOW),
    (err) => err instanceof SkolengoError && !err.auth,
  );
});
