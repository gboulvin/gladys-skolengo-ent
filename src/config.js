// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  api_base_url: 'https://api.skolengo.com/api/v1/bff-sko-app',
  timezone: 'Europe/Paris',
  // Seconds between two reads of the Skolengo service (Gladys polls once a
  // minute at most: slower intervals skip polls, see createPoller).
  poll_frequency: 900,
  // How many days ahead the timetable and the homework are read.
  days_ahead: 14,
};

const text = (value, fallback = '') => (typeof value === 'string' ? value.trim() : fallback);

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, number));
}

/**
 * Merge the user config with the defaults, forcing the types (a form can send
 * strings). Keys outside the schema (the rotated refresh token the integration
 * stores itself) are kept as they are.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...raw,
    oidc_well_known_url: text(raw.oidc_well_known_url),
    client_id: text(raw.client_id),
    client_secret: text(raw.client_secret),
    refresh_token: text(raw.refresh_token),
    student_id: text(raw.student_id),
    api_base_url:
      text(raw.api_base_url, DEFAULT_CONFIG.api_base_url) || DEFAULT_CONFIG.api_base_url,
    timezone: text(raw.timezone, DEFAULT_CONFIG.timezone) || DEFAULT_CONFIG.timezone,
    poll_frequency: clamp(raw.poll_frequency, 300, 3600, DEFAULT_CONFIG.poll_frequency),
    days_ahead: clamp(raw.days_ahead, 1, 60, DEFAULT_CONFIG.days_ahead),
  };
}

/** True when everything needed to talk to Skolengo is filled in. */
export function isConfigured(config) {
  return Boolean(
    config.oidc_well_known_url && config.client_id && config.refresh_token && config.student_id,
  );
}
