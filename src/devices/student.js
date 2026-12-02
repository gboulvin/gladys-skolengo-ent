// -----------------------------------------------------------------------------
// Device: the pupil followed in Skolengo. Read-only sensors, refreshed by the
// poll: counters (lessons today, cancelled lessons, pending homework) and two
// short texts (next lesson, next homework).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { timeIn } from '../skolengo.js';

const DEVICE_TYPE = 'student';

// Feature keys are forever (Gladys keys history and scenes on them).
export const FEATURE = {
  HOMEWORK_PENDING: 'homework_pending',
  LESSONS_TODAY: 'lessons_today',
  LESSONS_CANCELLED_TODAY: 'lessons_cancelled_today',
  NEXT_LESSON: 'next_lesson',
  NEXT_HOMEWORK: 'next_homework',
};

// Text states stay short: they are meant for a dashboard tile or a voice reply.
const MAX_TEXT = 200;

const counter = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
  min: 0,
  max: 1000,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

const text = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TEXT,
  type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
});

export const student = {
  key: DEVICE_TYPE,

  /** The platform id is the Skolengo student id, never a label. */
  deviceExternalId(gladys, config) {
    return config.student_id ? gladys.externalIds(DEVICE_TYPE, config.student_id).device : null;
  },

  /** Discovery payload, or null while the student id is not configured. */
  buildDevice(gladys, config) {
    if (!config.student_id) {
      return null;
    }
    const ids = gladys.externalIds(DEVICE_TYPE, config.student_id);
    return {
      name: 'Skolengo',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        counter(ids, FEATURE.HOMEWORK_PENDING, 'Pending homework'),
        counter(ids, FEATURE.LESSONS_TODAY, 'Lessons today'),
        counter(ids, FEATURE.LESSONS_CANCELLED_TODAY, 'Cancelled lessons today'),
        text(ids, FEATURE.NEXT_LESSON, 'Next lesson'),
        text(ids, FEATURE.NEXT_HOMEWORK, 'Next homework'),
      ],
    };
  },
};

/** external_id of a feature of the configured student. */
export function featureExternalId(gladys, config, key) {
  return gladys.externalIds(DEVICE_TYPE, config.student_id).feature(key);
}

/** Text of the next-lesson feature, e.g. "08:00 Maths (B12)". */
export function describeLesson(lesson, timeZone) {
  if (!lesson) {
    return '-';
  }
  const place = lesson.location ? ` (${lesson.location})` : '';
  return `${timeIn(lesson.start, timeZone)} ${lesson.subject || lesson.title}${place}`.slice(
    0,
    MAX_TEXT,
  );
}

/** Text of the next-homework feature, e.g. "2026-12-04 Maths: exercices 3 à 5". */
export function describeHomework(homework) {
  if (!homework) {
    return '-';
  }
  const subject = homework.subject ? ` ${homework.subject}:` : '';
  return `${homework.due.slice(0, 10)}${subject} ${homework.title}`.slice(0, MAX_TEXT);
}

/** Publish the summary; unchanged values are not sent again. */
export async function publishStudentStates(gladys, config, summary) {
  if (!config.student_id) {
    return;
  }
  const id = (key) => featureExternalId(gladys, config, key);
  await gladys.publishChangedStates(
    [
      {
        device_feature_external_id: id(FEATURE.HOMEWORK_PENDING),
        state: summary.pendingHomework.length,
      },
      { device_feature_external_id: id(FEATURE.LESSONS_TODAY), state: summary.lessonsToday },
      {
        device_feature_external_id: id(FEATURE.LESSONS_CANCELLED_TODAY),
        state: summary.cancelledToday,
      },
      {
        device_feature_external_id: id(FEATURE.NEXT_LESSON),
        text: describeLesson(summary.nextLesson, config.timezone),
      },
      {
        device_feature_external_id: id(FEATURE.NEXT_HOMEWORK),
        text: describeHomework(summary.nextHomework),
      },
    ],
    { heartbeat: 30 * 60 * 1000 },
  );
}
