// My Lists date and recurrence functions from HomeHub shared/vendor/lists-v1/model.js.
export function localDate(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateObject(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('Choose a valid date.');
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime()) || localDate(date) !== value) throw Error('Choose a valid date.');
  return date;
}

export function addDays(value, count) {
  const date = dateObject(value);
  date.setDate(date.getDate() + count);
  return localDate(date);
}


export function listDue(list, date) {
  const schedule = list.schedule;
  if (!schedule || date < schedule.start || (schedule.end && date > schedule.end)) return false;
  if (schedule.repeat === 'once') return date === schedule.start;
  if (schedule.skip.includes(date)) return false;
  const day = dateObject(date);
  return schedule.days.includes(schedule.repeat === 'weekly' ? day.getDay() : day.getDate());
}
