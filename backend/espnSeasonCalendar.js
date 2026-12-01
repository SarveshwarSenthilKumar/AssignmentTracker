const { calendarEntry, validDay } = require('./calendarEntries');

const base = 'https://site.api.espn.com/apis/site/v2/sports/';
const leagues = {
  nba: { path: 'basketball/nba', name: 'NBA', sport: 'Basketball', minutes: 150, seasonYearOffset: 1 },
  nfl: { path: 'football/nfl', name: 'NFL', sport: 'American football', minutes: 195, seasonYearOffset: 0 },
};
const cache = new Map();
const pending = new Map();
const idPattern = /^\d{1,12}$/;
const text = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : '';

async function lookup(path, parse) {
  const cached = cache.get(path);
  if (cached?.until > Date.now()) return cached.value;
  if (pending.has(path)) return pending.get(path);
  if (pending.size >= 6) throw new Error('Sports schedules are busy. Try again shortly.');
  const request = (async () => {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    if (!response.ok || !response.body) throw new Error('ESPN could not provide the schedule. Try again shortly.');
    const reader = response.body.getReader(), chunks = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4 * 1024 * 1024) throw new Error('The schedule exceeded the response limit.');
        chunks.push(Buffer.from(value));
      }
      let data;
      try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch { throw new Error('ESPN returned unreadable schedule data.'); }
      const value = parse(data);
      cache.delete(path);
      if (cache.size >= 96) cache.delete(cache.keys().next().value);
      cache.set(path, { value, until: Date.now() + 15 * 60000 });
      return value;
    } finally { await reader.cancel().catch(() => {}); }
  })();
  pending.set(path, request);
  try { return await request; }
  finally { pending.delete(path); }
}

function espnTeams(sport) {
  const league = leagues[sport];
  return lookup(league.path + '/teams?limit=40', data => {
    const teams = data?.sports?.[0]?.leagues?.[0]?.teams;
    if (!Array.isArray(teams)) throw new Error('ESPN did not provide a ' + league.name + ' team list.');
    return teams.map(({ team }) => ({ id: String(team?.id), name: text(team?.displayName, 120) }))
      .filter(team => idPattern.test(team.id) && team.name).sort((a, b) => a.name.localeCompare(b.name));
  });
}

async function espnSeason(sport, year, teamId) {
  const league = leagues[sport];
  if (typeof teamId !== 'string' || !idPattern.test(teamId)) throw new Error('Choose a team.');
  const team = (await espnTeams(sport)).find(item => item.id === teamId);
  if (!team) throw new Error('Choose a team from the ' + league.name + ' team list.');
  const providerYear = year + league.seasonYearOffset;
  return lookup(league.path + '/teams/' + teamId + '/schedule?season=' + providerYear + '&seasontype=2', data => {
    if (!Array.isArray(data?.events) || data.events.length > 150) throw new Error('ESPN returned an invalid schedule.');
    if (data.season?.year != null && Number(data.season.year) !== providerYear) throw new Error('The selected season is unavailable.');
    const entries = new Map();
    const sourceUrl = 'https://www.espn.com/' + sport + '/team/schedule/_/id/' + teamId + '/season/' + providerYear + '/seasontype/2';
    for (const game of data.events) {
      if (!idPattern.test(String(game?.id)) ||
        (game.season?.year != null && Number(game.season.year) !== providerYear) ||
        (game.season?.type != null && Number(game.season.type) !== 2)) continue;
      const match = game.competitions?.[0];
      if (!Array.isArray(match?.competitors)) continue;
      const selected = match.competitors.find(item => String(item.team?.id ?? item.id) === teamId);
      const opponent = match.competitors.find(item => String(item.team?.id ?? item.id) !== teamId);
      const opposingName = text(opponent?.team?.displayName || opponent?.team?.name, 120);
      if (!selected || !opposingName || /POSTPONED|CANCEL|SUSPENDED/i.test(match.status?.type?.name || game.status?.type?.name || '')) continue;
      const date = match.date || game.date;
      const day = typeof date === 'string' ? date.slice(0, 10) : '';
      const firstMonth = sport === 'nfl' ? '-08-01' : '-09-01';
      if (!validDay(day) || day < year + firstMonth || day >= (year + 1) + firstMonth) continue;
      const time = Date.parse(date);
      const timed = match.timeValid !== false && match.dateValid !== false && game.timeValid !== false &&
        /T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/i.test(date) && Number.isFinite(time);
      const externalId = sport + ':' + game.id;
      const entry = calendarEntry({
        title: (team.name + (selected.homeAway === 'away' ? ' @ ' : ' vs. ') + opposingName).slice(0, 200),
        kind: 'sports', sports: { sport: league.sport, league: league.name, team: team.name, opponent: opposingName },
        location: text(match.venue?.fullName, 300),
        notes: league.name + ' regular season\nSource: ESPN (' + sourceUrl + ')\n' +
          (timed ? 'End time is an estimated ' + league.minutes + '-minute block.' : 'Start time unconfirmed. Check ESPN before attending.') +
          '\nSchedule changes do not sync automatically.',
        allDay: !timed, ...(timed
          ? { startAt: new Date(time).toISOString(), endAt: new Date(time + league.minutes * 60000).toISOString() }
          : { startDate: day, endDate: day }),
      });
      entries.set(externalId, { ...entry, externalId });
    }
    if (!entries.size) throw new Error('No published regular-season games are available for this team and season.');
    return { year, teamId, team: team.name, source: 'ESPN', sourceUrl, entries: [...entries.values()].sort((a, b) =>
      (a.startAt?.toISOString() || a.startDate).localeCompare(b.startAt?.toISOString() || b.startDate)) };
  });
}

module.exports = { espnTeams, espnSeason };
