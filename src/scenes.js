// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions`. The scene TRIGGERS
// (homework_added, lesson_cancelled) are fired by src/sync.js.
//
// A scene action never fires a trigger as a consequence (it could loop through
// a scene): the refresh below reads with `emitEvents: false`.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshData } from './sync.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read Skolengo now and hand the counters to the following actions.
  async refresh_data(gladys, { config, refresh = refreshData }) {
    logger.info('Scene action refresh_data');
    const summary = await refresh(gladys, config, { emitEvents: false });
    return {
      pending_homework: summary.pendingHomework.length,
      lessons_today: summary.lessonsToday,
      cancelled_today: summary.cancelledToday,
    };
  },
};
