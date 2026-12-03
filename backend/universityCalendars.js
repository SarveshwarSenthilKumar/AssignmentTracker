const https = require('node:https');
const { createHash } = require('node:crypto');
const { resolvePublic } = require('./publicNetwork');
const { parseCalendarICS } = require('./calendarICS');

const universities = Object.freeze({
  txst: { label: 'Texas State University' },
  princeton: { label: 'Princeton University', url: 'https://my.princeton.edu/ical/princeton/ical_princeton.ics?calid=2', site: 'https://my.princeton.edu/events' },
  yale: { label: 'Yale University', url: 'https://yaleconnect.yale.edu/ical/yale/ical_yale.ics?calid=2', site: 'https://yaleconnect.yale.edu/events' },
});
const choices = Object.entries(universities).map(([id, { label }]) => ({ id, label }));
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

async function readFeed(start, defaultZone) {
  const signal = AbortSignal.timeout(12000);
  let url = publicCalendarUrl(start);
  for (let hop = 0; hop < 4; hop++) {
    const [address] = await resolvePublic(url.hostname, { signal });
    const result = await new Promise((resolve, reject) => {
      const request = https.get(url, {
        agent: false, signal,
        headers: { Accept: 'text/calendar, application/octet-stream;q=0.8, */*;q=0.1', 'Accept-Encoding': 'identity', 'User-Agent': 'AssignmentTracker calendar' },
        lookup: (_host, options, done) => options?.all ? done(null, [address]) : done(null, address.address, address.family),
      }, response => {
        if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
          response.destroy();
          resolve({ location: response.headers.location });
          return;
        }
        if (response.statusCode !== 200 || (response.headers['content-encoding'] && response.headers['content-encoding'] !== 'identity')) {
          response.destroy();
          reject(new Error('Calendar feed unavailable.'));
          return;
        }
        const chunks = [];
        let bytes = 0;
        response.on('data', chunk => {
          bytes += chunk.length;
          if (bytes > 2 * 1024 * 1024) response.destroy(new Error('Calendar feed is too large.'));
          else chunks.push(chunk);
        });
        response.on('end', () => resolve({ body: Buffer.concat(chunks).toString('utf8') }));
        response.on('error', reject);
      });
      request.on('error', reject);
    });
    if (result.body !== undefined) {
      if (!/^BEGIN:VCALENDAR\r?$/im.test(result.body) || !/^END:VCALENDAR\r?$/im.test(result.body)) {
        throw new Error('The link did not return an iCalendar feed.');
      }
      return parseCalendarICS(result.body, { maxEvents: 6000, defaultZone });
    }
    url = publicCalendarUrl(new URL(result.location, url).href);
  }
  throw new Error('Calendar feed redirects too many times.');
}

function eventUrl(value) {
  try { return publicCalendarUrl(value).href; } catch { return undefined; }
}

function createUniversityFeedCache() {
  const cache = new Map();
  let active = 0;
  return function universityFeed(url, refresh, defaultZone) {
    const cacheKey = JSON.stringify([url, defaultZone]);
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
      readFeed(url, defaultZone).then(events => {
        const cutoff = Date.now() - 31 * 86400000;
        const unique = new Map();
        for (const item of events) {
          if (item.status === 'CANCELLED' || Math.max(+item.startDate, +item.endDate || 0) < cutoff) continue;
          const id = createHash('sha256').update(JSON.stringify([url, item.uid || item.summary, item.startDate])).digest('hex');
          unique.set(id, {
            id: 'feed-' + id,
            name: item.summary.slice(0, 500), description: item.description?.slice(0, 5000),
            location: item.location?.slice(0, 500), startsOn: item.startDate, endsOn: item.endDate,
            allDay: item.allDay, startDate: item.calendarDate, endDate: item.calendarLastDate, url: eventUrl(item.url),
          });
        }
        result.events = [...unique.values()].sort((a, b) => a.startsOn - b.startsOn).slice(0, 1500);
        result.updatedAt = new Date();
        result.warning = '';
      }).catch(() => {
        result.warning = 'Could not refresh this calendar. Check that the link serves a public iCalendar feed without signing in.';
      }).finally(() => { active--; result.syncing = false; });
    }
    return {
      events: result.events, updatedAt: result.updatedAt, warning: result.warning,
      syncing: result.syncing || !result.attemptedAt, progress: 'Loading university events…',
    };
  };
}

module.exports = { universities, choices, selection, publicCalendarUrl, createUniversityFeedCache };
