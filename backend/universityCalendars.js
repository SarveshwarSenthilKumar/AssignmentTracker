const https = require('node:https');
const { createGunzip, createInflate, createBrotliDecompress } = require('node:zlib');
const { createHash } = require('node:crypto');
const { resolvePublic } = require('./publicNetwork');
const { parseCalendarICS } = require('./calendarICS');

const localistUniversity = (label, site) => ({ label, site, localist: new URL('/api/2/events', site).href });

const universities = Object.freeze({
  txst: { label: 'Texas State University' },
  cornell: localistUniversity('Cornell University', 'https://events.cornell.edu/'),
  mit: localistUniversity('Massachusetts Institute of Technology', 'https://calendar.mit.edu/'),
  ucsf: localistUniversity('University of California, San Francisco', 'https://calendar.ucsf.edu/'),
  ucsd: localistUniversity('University of California San Diego', 'https://calendar.ucsd.edu/'),
  colorado: localistUniversity('University of Colorado Boulder', 'https://calendar.colorado.edu/'),
  rochester: localistUniversity('University of Rochester', 'https://events.rochester.edu/'),
  princeton: { label: 'Princeton University', url: 'https://my.princeton.edu/ical/princeton/ical_princeton.ics', site: 'https://www.princeton.edu/events', fallback: 'https://libcal.princeton.edu/ical_subscribe.php?src=p&cid=12260', fallbackSite: 'https://libcal.princeton.edu/calendar' },
  yale: { label: 'Yale University', url: 'https://yaleconnect.yale.edu/ical/yale/ical_yale.ics', site: 'https://events.yale.edu/', localist: 'https://events.yale.edu/api/2/events' },
});
const choices = Object.entries(universities).map(([id, { label }]) => ({ id, label }))
  .sort((a, b) => a.label.localeCompare(b.label));
const selection = value => value === 'custom' || Object.hasOwn(universities, value) ? value : 'none';

function publicCalendarUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('Enter the public calendar subscription URL.');
  const url = new URL(value.trim().replace(/^webcal:/i, 'https:'));
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !url.hostname.includes('.') || /\.(?:local|internal|localhost)\.?$/i.test(url.hostname)) {
    throw new Error('Use a public HTTPS or webcal calendar link.');
  }
  url.hash = '';
  return url;
}

async function readCalendarResponse(start, accept, signal) {
  let url = publicCalendarUrl(start);
  for (let hop = 0; hop < 4; hop++) {
    const addresses = await resolvePublic(url.hostname, { signal });
    const result = await new Promise((resolve, reject) => {
      const request = https.get(url, {
        agent: false, signal,
        headers: { Accept: accept, 'Accept-Encoding': 'gzip, deflate, br', 'User-Agent': 'AssignmentTracker/1.0 (public university calendar)' },
        lookup: (_host, options, done) => options?.all ? done(null, addresses) : done(null, addresses[0].address, addresses[0].family),
      }, response => {
        if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
          response.destroy();
          resolve({ location: response.headers.location });
          return;
        }
        if (response.statusCode !== 200) {
          response.destroy();
          const error = new Error('Calendar provider returned an error.');
          error.status = response.statusCode;
          reject(error);
          return;
        }
        const encoding = response.headers['content-encoding']?.trim().toLowerCase() || 'identity';
        const decoder = new Map([['gzip', createGunzip], ['deflate', createInflate], ['br', createBrotliDecompress]]).get(encoding);
        if (encoding !== 'identity' && typeof decoder !== 'function') {
          response.destroy();
          reject(new Error('Calendar response encoding is unsupported.'));
          return;
        }
        const maxBytes = 2 * 1024 * 1024;
        const stream = encoding === 'identity' ? response : decoder();
        const chunks = [];
        let received = 0, expanded = 0;
        const tooLarge = () => {
          const error = new Error('Calendar feed is too large.');
          response.destroy();
          stream.destroy();
          reject(error);
        };
        response.on('error', error => { stream.destroy(); reject(error); });
        response.on('data', chunk => { received += chunk.length; if (received > maxBytes) tooLarge(); });
        stream.on('error', error => { response.destroy(); reject(error); });
        stream.on('data', chunk => {
          expanded += chunk.length;
          if (expanded > maxBytes) tooLarge();
          else chunks.push(chunk);
        });
        stream.on('end', () => resolve({ body: Buffer.concat(chunks).toString('utf8') }));
        if (stream !== response) response.pipe(stream);
      });
      request.on('error', reject);
    });
    if (result.body !== undefined) return result.body;
    url = publicCalendarUrl(new URL(result.location, url).href);
  }
  throw new Error('Calendar feed redirects too many times.');
}

async function readFeed(url, defaultZone) {
  const body = (await readCalendarResponse(url, 'text/calendar, application/octet-stream;q=0.8, */*;q=0.1', AbortSignal.timeout(12000)))
    .replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!body.startsWith('BEGIN:VCALENDAR\n') || !body.endsWith('\nEND:VCALENDAR')) {
    throw new Error('The calendar provider returned a page instead of an iCalendar feed.');
  }
  return parseCalendarICS(body, { maxEvents: 6000, defaultZone });
}

async function readLocalist(url) {
  const signal = AbortSignal.timeout(12000);
  const events = [];
  for (let page = 1; page <= 4; page++) {
    const feed = new URL(url);
    feed.search = new URLSearchParams({ days: '45', pp: '100', page: String(page), for: 'main' });
    const data = JSON.parse(await readCalendarResponse(feed.href, 'application/json', signal));
    if (!Array.isArray(data.events)) throw new Error('The public events response was unavailable.');
    for (const record of data.events) {
      const event = record?.event;
      const title = event?.title || event?.name;
      if (typeof title !== 'string' || !title.trim() || !Array.isArray(event.event_instances)) continue;
      for (const record of event.event_instances) {
        const instance = record?.event_instance;
        const startDate = new Date(instance?.start);
        if (typeof instance?.start !== 'string' || !Number.isFinite(+startDate)) continue;
        const endDate = instance.end ? new Date(instance.end) : undefined;
        const allDay = instance.all_day === true;
        events.push({
          uid: String(instance.id || event.id), summary: title,
          startDate, endDate: Number.isFinite(+endDate) ? endDate : undefined, allDay,
          calendarDate: allDay ? instance.start.slice(0, 10) : undefined,
          description: typeof event.description_text === 'string' ? event.description_text : undefined,
          location: typeof event.location_name === 'string' ? event.location_name : undefined, url: event.localist_url,
          status: event.status === 'cancelled' || event.status === 'canceled' ? 'CANCELLED' : undefined,
        });
      }
    }
    if (page >= Number(data.page?.total || 1) || !data.events.length) break;
  }
  return events;
}

async function loadUniversityEvents(url, zone, preset) {
  if (preset?.localist) {
    try { return { events: await readLocalist(preset.localist) }; }
    catch (error) {
      if (!preset.url) throw error;
      // Try the university's published iCalendar subscription when available.
    }
  }
  try {
    return { events: await readFeed(url, zone) };
  } catch (error) {
    if (!preset?.fallback) throw error;
    const events = await readFeed(preset.fallback, zone);
    return {
      events, site: preset.fallbackSite,
      sourceNote: 'Showing Princeton University Library events while the university-wide feed is unavailable.',
    };
  }
}

function feedError(error, label) {
  if (error.status) return `${label} returned HTTP ${error.status}. Try refreshing again later.`;
  if (['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID'].includes(error.code)) {
    return 'The backend could not verify the calendar provider’s HTTPS certificate.';
  }
  if (error.name === 'AbortError' || error.name === 'TimeoutError' || error.code === 'ETIMEDOUT') return `${label} took too long to respond.`;
  if (error.message === 'The calendar provider returned a page instead of an iCalendar feed.') return error.message;
  return `Could not reach ${label}. Try refreshing again later.`;
}

function eventUrl(value) {
  try { return publicCalendarUrl(value).href; } catch { return undefined; }
}

function createUniversityFeedCache() {
  const cache = new Map();
  let active = 0;
  return function universityFeed(url, refresh, defaultZone, preset) {
    const cacheKey = JSON.stringify([url, defaultZone, preset?.localist]);
    let result = cache.get(cacheKey);
    if (!result) {
      if (cache.size >= 64) {
        const oldest = [...cache].find(([, entry]) => !entry.syncing);
        if (oldest) cache.delete(oldest[0]);
      }
      result = { events: [], attemptedAt: 0, syncing: false, updatedAt: null, warning: '' };
      cache.set(cacheKey, result);
    }
    const interval = refresh ? 60000 : result.warning ? 300000 : 3600000;
    if (!result.syncing && active < 4 && Date.now() - result.attemptedAt >= interval) {
      active++;
      result.syncing = true;
      result.attemptedAt = Date.now();
      loadUniversityEvents(url, defaultZone, preset).then(({ events, site, sourceNote }) => {
        const cutoff = Date.now() - 31 * 86400000;
        const unique = new Map();
        for (const item of events) {
          if (item.status === 'CANCELLED' || Math.max(+item.startDate, +item.endDate || 0) < cutoff) continue;
          const id = createHash('sha256').update(JSON.stringify([url, item.uid || item.summary, item.startDate])).digest('hex');
          unique.set(id, {
            id: 'feed-' + id,
            name: item.summary.slice(0, 500), description: item.description?.slice(0, 5000),
            location: item.location?.slice(0, 500), startsOn: item.startDate, endsOn: item.endDate,
            allDay: item.allDay, startDate: item.calendarDate, endDate: item.calendarLastDate, url: eventUrl(item.url) || site,
          });
        }
        result.events = [...unique.values()].sort((a, b) => a.startsOn - b.startsOn).slice(0, 1500);
        result.updatedAt = new Date();
        result.warning = '';
        result.sourceNote = sourceNote;
      }).catch(error => {
        result.warning = feedError(error, preset ? `${preset.label}’s calendar` : 'the calendar provider');
      }).finally(() => { active--; result.syncing = false; });
    }
    return {
      events: result.events, updatedAt: result.updatedAt, warning: result.warning, sourceNote: result.sourceNote,
      syncing: result.syncing || !result.attemptedAt, progress: 'Loading university events…',
    };
  };
}

module.exports = { universities, choices, selection, publicCalendarUrl, createUniversityFeedCache };
