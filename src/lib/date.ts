/**
 * Returns YYYY-MM-DD in the user's local timezone (avoids UTC day-shift bugs
 * between midnight and UTC+offset hours such as 00:00–05:29 in Sri Lanka).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
