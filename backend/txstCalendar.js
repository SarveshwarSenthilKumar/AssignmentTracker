const { scrapeTxstEvents } = require('./scrapeTxstEvents');
const { universities, choices, selection, publicCalendarUrl, createUniversityFeedCache } = require('./universityCalendars');
const visibility = user => ({
  hiddenCalendarIds: user.hiddenCalendarIds || [],
  hideTxstEvents: !!user.hideTxstEvents,
  calendarUniversity: selection(user.calendarUniversity),
  calendarFeedUrl: user.calendarFeedUrl || ''
});
const publicVisibility = user => ({ ...visibility(user), hideTxstEvents: selection(user.calendarUniversity) === 'none' });

// Shared public data: no personal calendar records or credentials are involved.
function registerTxstCalendar(app, authenticateToken, User, history, resourceLimits) {
  const feed = createUniversityFeedCache();
  let events = [], updatedAt = null, attemptedAt = 0, syncing = false;
  let warning = '', progress = '', complete = false;
  const refresh = () => {
    syncing = true;
    attemptedAt = Date.now();
    progress = 'Loading TXST event listings…';
    warning = '';
    scrapeTxstEvents({
      onProgress: message => { progress = message; },
      onEvent: event => {
        const index = events.findIndex(previous => String(previous.id) === String(event.id));
        if (index < 0) events.push(event);
        else if (event.raw.detail || !events[index].raw.detail) events[index] = event;
      },
    })
      .then(result => {
        if (result.complete) events = result.events;
        else {
          // Keep previously collected details when a refresh only partially succeeds.
          const merged = new Map(events.map(event => [String(event.id), event]));
          for (const event of result.events) {
            const previous = merged.get(String(event.id));
            merged.set(String(event.id), !event.raw.detail && previous?.raw.detail ? previous : event);
          }
          events = [...merged.values()];
        }
        complete = result.complete;
        if (result.complete) updatedAt = result.scrapedAt;
        else warning = `Some TXST events could not be loaded. ${result.errors[0]?.message || 'Try refreshing later.'}`;
      })
      .catch(error => { complete = false; warning = `TXST events are temporarily unavailable: ${error.message}`; })
      .finally(() => { syncing = false; progress = ''; });
  };
  const respond = async (req, res) => {
    let preferences;
    try {
      preferences = await User.findById(req.user.userId).select('hiddenCalendarIds hideTxstEvents calendarUniversity +calendarFeedUrl timeZone').lean();
      if (!preferences) return res.status(404).json({message:'Account not found.'});
    } catch { return res.status(500).json({message:'Could not load calendar preferences.'}); }
    res.set('Cache-Control', 'no-store');
    const preferencesData = { ...publicVisibility(preferences), universityOptions: choices };
    const university = preferencesData.calendarUniversity;
    if (university !== 'txst') {
      const preset = Object.hasOwn(universities, university) ? universities[university] : null;
      const url = university === 'custom' ? preferences.calendarFeedUrl : (preset?.url || preset?.localist);
      const data = url ? feed(url, req.method === 'POST', preset ? 'America/New_York' : preferences.timeZone || 'UTC', preset) : { events: [], syncing: false, progress: '', warning: '', updatedAt: null };
      return res.json({ ...data, events: data.events.map(event => ({ ...event, url: event.url || preset?.site })), ...preferencesData, universityCalendarSite: preset?.site });
    }
    const interval = complete ? 60 * 60 * 1000 : 5 * 60 * 1000;
    const refreshRequested = req.method === 'POST';
    if (!syncing && Date.now() - attemptedAt >= (refreshRequested ? 60000 : interval)) refresh();
    res.set('Cache-Control', 'no-store');
    res.json({ events: events.map(({ raw, ...event }) => event), syncing, progress, warning, complete, updatedAt, ...preferencesData });
  };
  app.get('/api/calendar/txst-events', authenticateToken, respond);
  app.post('/api/calendar/txst-events/refresh', authenticateToken, respond);
  app.put('/api/calendar/visibility', authenticateToken, async (req,res)=>{
    const {action,id,ids}=req.body||{};
    if(action==='hide'&&(ids!==undefined||typeof id!=='string'))return res.status(400).json({message:'Single event removal requires exactly one event ID.'});
    if(action==='hide-many'&&id!==undefined)return res.status(400).json({message:'Use the matching event selection for bulk removal.'});
    let update;
    if(action==='hide' && typeof id==='string' && /^(?:txst:[\w-]{1,100}|(?:task|planned):[a-f\d]{24})$/i.test(id)) update={$addToSet:{hiddenCalendarIds:id}};
    else if(action==='hide-many' && Array.isArray(ids) && ids.length>0 && ids.length<=10000 && ids.every(value=>typeof value==='string'&&/^(?:txst:[\w-]{1,100}|(?:task|planned|entry):[a-f\d]{24})$/i.test(value))) update={$addToSet:{hiddenCalendarIds:{$each:[...new Set(ids)]}}};
    else if(action==='hide-txst') update={$set:{calendarUniversity:'none',hideTxstEvents:true}};
    else if(action==='set-university' && typeof id==='string' && (id==='none' || selection(id)!=='none')) {
      if (id === 'custom') {
        let url;
        try { url = publicCalendarUrl(req.body.url).href; }
        catch { return res.status(400).json({ message: 'Paste a public HTTPS or webcal iCalendar subscription URL.' }); }
        try {
          if (!await resourceLimits.rate('calendar-feed-change', String(req.user.userId), 6)) {
            return res.status(429).json({ message: 'Wait a minute before changing the calendar link again.' });
          }
        } catch { return res.status(503).json({ message: 'Could not update the calendar link. Try again.' }); }
        update = { $set: { calendarUniversity: id, hideTxstEvents: false, calendarFeedUrl: url } };
      } else update = { $set: { calendarUniversity: id, hideTxstEvents: id === 'none' } };
    }
    else if(action==='restore') update={$set:{hiddenCalendarIds:[]}};
    else return res.status(400).json({message:'Choose a valid calendar item or action.'});
    try {
      const user=await history.mutate(req.user.userId,action==='set-university'?'change university calendar':action==='restore'?'restore removed events':action==='hide-many'?'remove matching events':action==='hide-txst'?'remove all TXST events':'remove event',async session=>{
        const previous=await User.findById(req.user.userId).select('+calendarFeedUrl').session(session).lean();
        if(!previous)throw new Error('Account not found.');
        const saved=await User.findByIdAndUpdate(req.user.userId,update,{new:true,runValidators:true,session}).select('hiddenCalendarIds hideTxstEvents calendarUniversity +calendarFeedUrl timeZone').lean();
        return {value:saved,kind:'visibility',before:visibility(previous),after:visibility(saved)};
      });
      if(!user)return res.status(404).json({message:'Account not found.'});
      res.json(publicVisibility(user));
    } catch { res.status(500).json({message:'Could not save calendar visibility.'}); }
  });
}

module.exports = { registerTxstCalendar };
