// -----------------------------------------------------------------------------
// Data refresh: read Skolengo, keep the last snapshot, publish the device
// states, fire the scene triggers and report the connection status.
//
// Everything that needs fresh data (poll, configuration button, dashboard
// button, scene action) goes through refreshData().
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { msg } from './i18n.js';
import { SkolengoError, createClient, summarize } from './skolengo.js';
import { publishStudentStates } from './devices/student.js';

const logger = createLogger({ name: 'sync' });

export const HOMEWORK_ADDED_TRIGGER = 'homework_added';
export const LESSON_CANCELLED_TRIGGER = 'lesson_cancelled';

// The core admits 300 scene events a minute: a burst after a long outage is
// capped, the rest is dropped (it is already in the snapshot).
const MAX_EVENTS_PER_REFRESH = 10;

const DAY_MS = 24 * 60 * 60 * 1000;

let snapshot = null;
let knownHomework = null;
let knownCancelled = null;
let inFlight = null;
// Refresh token rotated by the service, with the configured token it came from.
let rotated = null;

/** Last summary read from Skolengo, or null before the first read. */
export function getSnapshot() {
  return snapshot;
}

/** Forget everything (tests). */
export function resetState() {
  snapshot = null;
  knownHomework = null;
  knownCancelled = null;
  inFlight = null;
  rotated = null;
}

function effectiveRefreshToken(config) {
  if (rotated?.origin === config.refresh_token) {
    return rotated.current;
  }
  if (config.refresh_token_origin === config.refresh_token && config.refresh_token_current) {
    return config.refresh_token_current;
  }
  return config.refresh_token;
}

/** Message shown in the Configuration screen when the connection is down. */
export function describeError(err) {
  if (err instanceof SkolengoError && err.auth) {
    return msg(
      'Skolengo refused the credentials: generate a new refresh token.',
      "Skolengo a refusé les identifiants : générez un nouveau jeton d'actualisation.",
      'Skolengo hat die Zugangsdaten abgelehnt: Erzeuge ein neues Refresh-Token.',
      'Skolengo rechazó las credenciales: genera un nuevo token de actualización.',
    );
  }
  return msg(
    'Skolengo cannot be reached right now, retrying later.',
    "Skolengo est injoignable pour l'instant, nouvelle tentative plus tard.",
    'Skolengo ist gerade nicht erreichbar, spätere Wiederholung.',
    'Skolengo no está disponible ahora, se reintentará más tarde.',
  );
}

async function readAndPublish(gladys, config, { emitEvents, clientFactory, now }) {
  const refreshToken = effectiveRefreshToken(config);
  const client = clientFactory(
    { ...config, refresh_token: refreshToken },
    {
      onRefreshToken: async (token) => {
        rotated = { origin: config.refresh_token, current: token };
        // Outside the config_schema: internal storage, never shown in the UI.
        await gladys.setConfig({
          refresh_token_current: token,
          refresh_token_origin: config.refresh_token,
        });
      },
    },
  );
  const from = new Date(now.getTime() - DAY_MS);
  const to = new Date(now.getTime() + config.days_ahead * DAY_MS);
  const [lessons, homework] = await Promise.all([
    client.getLessons(from, to),
    client.getHomework(from, to),
  ]);

  const next = summarize({ lessons, homework, now, timeZone: config.timezone });
  const added = homework.filter((item) => !item.done && !knownHomework?.has(item.id));
  const cancelled = lessons.filter((lesson) => lesson.cancelled && !knownCancelled?.has(lesson.id));
  const seeded = knownHomework !== null;

  if (emitEvents) {
    // The first read only seeds what already exists: it is not news. A read
    // without events (scene action) leaves the sets alone, so the next
    // regular poll still announces what it found.
    knownHomework = new Set(homework.map((item) => item.id));
    knownCancelled = new Set(lessons.filter((l) => l.cancelled).map((l) => l.id));
  }
  snapshot = next;
  await publishStudentStates(gladys, config, next);

  if (emitEvents && seeded) {
    await fireEvents(gladys, config, added, cancelled);
  }
  return next;
}

async function fireEvents(gladys, config, added, cancelled) {
  let budget = MAX_EVENTS_PER_REFRESH;
  for (const item of added) {
    if (budget-- <= 0) {
      return;
    }
    await gladys.publishSceneEvent(HOMEWORK_ADDED_TRIGGER, {
      subject: item.subject,
      title: item.title.slice(0, 500),
      due_date: item.due.slice(0, 10),
    });
  }
  for (const lesson of cancelled) {
    if (budget-- <= 0) {
      return;
    }
    await gladys.publishSceneEvent(LESSON_CANCELLED_TRIGGER, {
      subject: lesson.subject,
      title: lesson.title,
      start: lesson.start,
      location: lesson.location,
    });
  }
}

/**
 * Read Skolengo and propagate the result. Concurrent calls share one read.
 *
 * `emitEvents: false` is for a read caused by a scene action: a trigger fired
 * as a consequence of an action could loop through a scene.
 * @returns {Promise<ReturnType<typeof summarize>>}
 */
export function refreshData(
  gladys,
  config,
  { emitEvents = true, clientFactory = createClient, now = new Date() } = {},
) {
  if (!isConfigured(config)) {
    return Promise.reject(new SkolengoError('The integration is not configured yet'));
  }
  inFlight ??= readAndPublish(gladys, config, { emitEvents, clientFactory, now })
    .then(async (result) => {
      await gladys.setConnectionStatus(true);
      gladys.requestWidgetRefresh('school_overview');
      return result;
    })
    .catch(async (err) => {
      logger.error(`Refresh failed: ${err.message}`);
      await gladys.setConnectionStatus(false, describeError(err)).catch(() => {});
      throw err;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
