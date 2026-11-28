const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T12:00:00Z`)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0,10) === value;
const instant = value => typeof value === 'string' && validDay(value.slice(0,10)) && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
function calendarEntry(body) {
  if (!body || typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 200) throw new Error('Enter a title of up to 200 characters.');
  if (!['appointment','marker','sports','class'].includes(body.kind) || typeof body.allDay !== 'boolean') throw new Error('Choose a valid calendar entry type.');
  for (const [key, limit] of [['notes',4000],['location',300]]) if (body[key] !== undefined && (typeof body[key] !== 'string' || body[key].length > limit)) throw new Error(`${key === 'notes' ? 'Notes' : 'Location'} is too long or invalid.`);
  if (body.done !== undefined && typeof body.done !== 'boolean') throw new Error('Invalid completion state.');
  const result = { title: body.title.trim(), kind: body.kind, notes: body.notes?.trim() || '', location: body.location?.trim() || '', allDay: body.kind === 'marker' || body.allDay, done: body.done ?? false };
  if (body.meetingNotes !== undefined) {
    if (typeof body.meetingNotes !== 'string' || body.meetingNotes.length > 12000) throw new Error('Use up to 12,000 characters for meeting notes.');
    result.meetingNotes = body.meetingNotes.trim();
  }
  if (body.reminderMinutes !== undefined) {
    if (![null, 0, 5, 15, 30, 60, 1440].includes(body.reminderMinutes)) throw new Error('Choose a valid reminder time.');
    result.reminderMinutes = body.reminderMinutes;
  }
  if(body.categoryId!==undefined){
    if(body.categoryId!==null&&(typeof body.categoryId!=='string'||!/^[a-f\d-]{36}$/i.test(body.categoryId)))throw new Error('Choose a valid calendar category.');
    result.categoryId=body.categoryId;
  }
  if(body.kind==='sports'){
    const sports=body.sports??{};
    if(!sports||typeof sports!=='object'||Array.isArray(sports))throw new Error('Enter valid sports event details.');
    result.sports={};
    for(const key of ['sport','league','team','opponent']){
      if(sports[key]!==undefined&&(typeof sports[key]!=='string'||sports[key].length>120))throw new Error('Sports event fields must be text up to 120 characters.');
      result.sports[key]=sports[key]?.trim()||'';
    }
  }else result.sports=null;
  for (const key of ['taskIds','documentIds']) {
    if (body[key] === undefined) continue;
    if (!Array.isArray(body[key]) || body[key].length > 100 || body[key].some(id => typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id))) throw new Error('Choose up to 100 valid task or document links.');
    result[key] = [...new Set(body[key].map(id => id.toLowerCase()))];
  }
  if (result.allDay) {
    if (!validDay(body.startDate) || !validDay(body.endDate || body.startDate)) throw new Error('Choose valid calendar dates.');
    if ((body.endDate || body.startDate) < body.startDate) throw new Error('The end date must be on or after the start date.');
    Object.assign(result, { startDate: body.startDate, endDate: body.endDate || body.startDate, startAt: null, endAt: null });
  } else {
    const noEnd=body.kind==='appointment'&&(body.endAt==null||body.endAt==='');
    if (!instant(body.startAt) || (!noEnd&&!instant(body.endAt))) throw new Error('Choose a valid start time and, if provided, a valid end time.');
    if (!noEnd&&Date.parse(body.endAt) <= Date.parse(body.startAt)) throw new Error('The end time must be after the start time.');
    Object.assign(result, { startAt: new Date(body.startAt), endAt: noEnd?null:new Date(body.endAt), startDate: body.startAt.slice(0,10), endDate: noEnd?body.startAt.slice(0,10):body.endAt.slice(0,10) });
  }
  return result;
}
module.exports = { calendarEntry, validDay };
