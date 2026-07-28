export function formatVoyageDuration(hours: number): string {
  if (hours < 24) return 'under a day';
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function formatArrivalETA(
  arrivalHour: number,
  nowHour: number,
): string {
  const remaining = arrivalHour - nowHour;
  if (remaining <= 0) return 'arriving now';
  const days = Math.floor(remaining / 24);
  const hours = remaining % 24;
  if (days === 0) return `in ${hours}h`;
  if (hours === 0) return `in ${days}d`;
  return `in ${days}d ${hours}h`;
}
