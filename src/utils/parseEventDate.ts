/**
 * Parses "YYYY-MM-DD" into a Date at *local* midnight.
 * `new Date('2026-05-30')` parses as UTC midnight, so `.getDate()` renders
 * May 29 for visitors west of UTC; constructing from parts avoids that.
 */
export function parseEventDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}
