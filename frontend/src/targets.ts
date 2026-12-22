// Compare the last day of the disclosed period with the selected catalogue day.
export function targetPassed(target: string, date: string) {
  const match = /^(\d{4})(?:-(?:(Q|H)?(\d{1,2}))(?:-(\d{2}))?)?$/.exec(target);
  if (!match) return false;
  const [,year,unit,value,day] = match;
  const month = Number(value || 12) * (unit === 'Q' ? 3 : unit === 'H' ? 6 : 1);
  const end = new Date(Date.UTC(+year, day ? month-1 : month, Number(day || 0)));
  return date > end.toISOString().slice(0,10);
}
export const formatDate = (date: string) =>
  new Date(date+"T00:00:00Z").toLocaleDateString("en-CA",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
