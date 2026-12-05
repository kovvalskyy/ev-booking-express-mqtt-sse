export function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

export function minutesDiff(startIso, endIso) {
  return (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000;
}

export function isSameDay(startIso, endIso) {
  return dayKey(new Date(startIso)) === dayKey(new Date(endIso));
}
