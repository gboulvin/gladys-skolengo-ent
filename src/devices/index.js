// -----------------------------------------------------------------------------
// Device registry. Each device type lives in its own file and exposes:
//   - key
//   - deviceExternalId(gladys, config): external_id, for dispatch
//   - buildDevice(gladys, config): discovery payload (null when not available
//     yet). Every feature carries `name`, `min`, `max`, `read_only` and
//     `has_feedback`, even a text one (min: 0, max: 0).
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { student } from './student.js';

export const DEVICE_BLUEPRINTS = [student];

/** Discovery payload for Gladys: the devices that can be built right now. */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config)).filter(Boolean);
}

/** The blueprint that owns a device, from its external_id. */
export function findBlueprintByDevice(gladys, device, config) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys, config) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 900 s interval does not slip to 960 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher. Gladys polls once a minute at most; the
 * user's `poll_frequency` (seconds) is applied by skipping the polls in
 * between. `read(gladys, config)` does the work; a read that throws is retried
 * at the next poll. Resolves `true` when the device was read.
 */
export function createPoller(read) {
  let lastRead;
  return async function pollDevice(gladys, device, config) {
    if (!findBlueprintByDevice(gladys, device, config)) {
      return false;
    }
    const now = Date.now();
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await read(gladys, config);
    lastRead = now;
    return true;
  };
}
