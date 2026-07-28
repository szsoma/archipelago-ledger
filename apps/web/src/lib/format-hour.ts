export function formatHour(hour: number): string {
  const day = Math.floor(hour / 24) + 1;
  const hourOfDay = hour % 24;
  return `Day ${day}, ${String(hourOfDay).padStart(2, '0')}:00`;
}

export function formatHoursRemaining(hours: number): string {
  if (hours <= 0) return 'overdue';
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  if (days === 0) return `${rest}h left`;
  return rest === 0 ? `${days}d left` : `${days}d ${rest}h left`;
}
