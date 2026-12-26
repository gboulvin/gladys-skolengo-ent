// -----------------------------------------------------------------------------
// Skolengo / Kosmos cloud client and data model.
//
// The service is the mobile-app backend of the Skolengo ENT: JSON:API
// documents behind an OpenID Connect bearer token. The user logs in once with
// their ENT account (outside Gladys) and gives the integration the resulting
// refresh token; this client trades it for short-lived access tokens.
// Nothing here logs a token.
// -----------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 20_000;
// Renew the access token a little before it really expires.
const TOKEN_MARGIN_MS = 60_000;

export class SkolengoError extends Error {
  constructor(message, { auth = false } = {}) {
    super(message);
    this.name = 'SkolengoError';
    // True when the credentials are refused: retrying cannot help.
    this.auth = auth;
  }
}

const isoDay = (date) => date.toISOString().slice(0, 10);

/**
 * Create a client. `fetchImpl` and `now` are injectable for the tests.
 * `onRefreshToken(token)` is called when the service rotates the refresh token.
 */
export function createClient(config, { fetchImpl = fetch, now = Date.now, onRefreshToken } = {}) {
  let refreshToken = config.refresh_token;
  let accessToken = null;
  let accessExpiresAt = 0;
  let tokenEndpoint = null;

  async function getJson(url, options) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...options,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new SkolengoError(`Skolengo is unreachable: ${err.message}`);
    }
    if (!response.ok) {
      throw new SkolengoError(`Skolengo answered HTTP ${response.status}`, {
        auth: response.status === 401 || response.status === 400 || response.status === 403,
      });
    }
    return response.json();
  }

  async function discoverTokenEndpoint() {
    if (!tokenEndpoint) {
      const wellKnown = await getJson(config.oidc_well_known_url);
      if (!wellKnown.token_endpoint) {
        throw new SkolengoError('The OpenID Connect discovery document has no token_endpoint');
      }
      tokenEndpoint = wellKnown.token_endpoint;
    }
    return tokenEndpoint;
  }

  async function getAccessToken() {
    if (accessToken && now() < accessExpiresAt - TOKEN_MARGIN_MS) {
      return accessToken;
    }
    const endpoint = await discoverTokenEndpoint();
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config.client_id,
      refresh_token: refreshToken,
    });
    if (config.client_secret) {
      body.set('client_secret', config.client_secret);
    }
    const token = await getJson(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!token.access_token) {
      throw new SkolengoError('The token endpoint returned no access token', { auth: true });
    }
    accessToken = token.access_token;
    accessExpiresAt = now() + (Number(token.expires_in) || 300) * 1000;
    if (token.refresh_token && token.refresh_token !== refreshToken) {
      refreshToken = token.refresh_token;
      await onRefreshToken?.(refreshToken);
    }
    return accessToken;
  }

  async function api(path, params) {
    const url = new URL(`${config.api_base_url.replace(/\/+$/, '')}${path}`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
    return getJson(url, {
      headers: { Authorization: `Bearer ${await getAccessToken()}`, Accept: 'application/json' },
    });
  }

  return {
    /** Lessons between two days (Date objects), cancelled ones included. */
    async getLessons(from, to) {
      const json = await api('/agendas', {
        'filter[student.id]': config.student_id,
        'filter[date][GE]': isoDay(from),
        'filter[date][LE]': isoDay(to),
        include: 'lessons,lessons.subject',
      });
      return parseLessons(json);
    },
    /** Homework due between two days (Date objects). */
    async getHomework(from, to) {
      const json = await api('/homework-assignments', {
        'filter[student.id]': config.student_id,
        'filter[dueDate][GE]': isoDay(from),
        'filter[dueDate][LE]': isoDay(to),
        include: 'subject',
      });
      return parseHomework(json);
    },
  };
}

// --- JSON:API parsing ---------------------------------------------------------

function indexIncluded(json) {
  const map = new Map();
  for (const resource of json?.included ?? []) {
    map.set(`${resource.type}:${resource.id}`, resource);
  }
  return map;
}

function subjectOf(resource, included) {
  const ref = resource.relationships?.subject?.data;
  const subject = ref ? included.get(`${ref.type}:${ref.id}`) : undefined;
  return (
    subject?.attributes?.label ?? subject?.attributes?.name ?? resource.attributes?.title ?? ''
  );
}

/** Strip the HTML of a homework body down to plain text. */
export function htmlToText(html) {
  return String(html ?? '')
    .replace(/<br\s*\/?>|<\/p>|<\/li>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @typedef {{ id: string, title: string, subject: string, start: string, end: string, location: string, cancelled: boolean }} Lesson
 * @typedef {{ id: string, title: string, subject: string, due: string, done: boolean }} Homework
 */

/** @returns {Lesson[]} lessons sorted by start */
export function parseLessons(json) {
  const included = indexIncluded(json);
  const lessons = [];
  for (const resource of included.values()) {
    if (resource.type !== 'lesson' || !resource.attributes?.startDateTime) {
      continue;
    }
    const { attributes } = resource;
    lessons.push({
      id: String(resource.id),
      title: attributes.title ?? '',
      subject: subjectOf(resource, included),
      start: attributes.startDateTime,
      end: attributes.endDateTime ?? attributes.startDateTime,
      location: attributes.location ?? '',
      cancelled: attributes.canceled === true || attributes.cancelled === true,
    });
  }
  return lessons.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/** @returns {Homework[]} homework sorted by due date */
export function parseHomework(json) {
  const included = indexIncluded(json);
  const homework = [];
  for (const resource of json?.data ?? []) {
    const { attributes } = resource;
    if (!attributes?.dueDateTime && !attributes?.dueDate) {
      continue;
    }
    homework.push({
      id: String(resource.id),
      title: htmlToText(attributes.title || attributes.html),
      subject: subjectOf(resource, included),
      due: attributes.dueDateTime ?? attributes.dueDate,
      done: attributes.done === true,
    });
  }
  return homework.sort((a, b) => Date.parse(a.due) - Date.parse(b.due));
}

// --- Summary ----------------------------------------------------------------

// Intl formatters hold native memory the GC does not see: build each one once
// per locale and time zone and reuse it, rather than at every call. A time
// zone Intl refuses throws here, as before, and is never cached.
const formatters = new Map();
function formatter(locale, options) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, format);
  }
  return format;
}

/** Calendar day (YYYY-MM-DD) of an instant in a time zone. */
export function dayIn(instant, timeZone) {
  const date = new Date(instant);
  try {
    return formatter('en-CA', { timeZone }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** "HH:MM" of an instant in a time zone. */
export function timeIn(instant, timeZone) {
  const date = new Date(instant);
  try {
    return formatter('fr-FR', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

/**
 * What the devices and the widget show, from the raw lists.
 * @param {{ lessons: Lesson[], homework: Homework[], now: Date, timeZone: string }} input
 */
export function summarize({ lessons, homework, now, timeZone }) {
  const today = dayIn(now, timeZone);
  const todays = lessons.filter((lesson) => dayIn(lesson.start, timeZone) === today);
  const pending = homework.filter((item) => !item.done && dayIn(item.due, timeZone) >= today);
  const nextLesson = lessons.find(
    (lesson) => !lesson.cancelled && Date.parse(lesson.end) > now.getTime(),
  );
  return {
    updatedAt: now.toISOString(),
    lessonsToday: todays.filter((lesson) => !lesson.cancelled).length,
    cancelledToday: todays.filter((lesson) => lesson.cancelled).length,
    pendingHomework: pending,
    nextLesson: nextLesson ?? null,
    nextHomework: pending[0] ?? null,
  };
}
