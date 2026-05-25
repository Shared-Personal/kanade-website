/**
 * Converts an ISO 8601 datetime string to the local JST date and time strings.
 *
 * Input:  "2026-07-04T12:00:00+09:00"  (already JST)
 * Output: { date: "2026-07-04", time: "12:00 JST" }
 *
 * Input:  "2026-07-04T03:00:00Z"  (UTC midnight = 12:00 JST)
 * Output: { date: "2026-07-04", time: "12:00 JST" }
 *
 * Strategy: parse the UTC milliseconds from the offset-aware string,
 * then add 9 hours to get JST wall time.
 */
export function parseIsoToJst(iso: string): { date: string; time: string } {
  const offsetMatch = iso.match(/([+-])(\d{2}):(\d{2})$/)
  let utcMs: number

  if (offsetMatch) {
    const sign = offsetMatch[1] === '+' ? 1 : -1
    const offsetHours = parseInt(offsetMatch[2], 10)
    const offsetMinutes = parseInt(offsetMatch[3], 10)
    const offsetMs = sign * (offsetHours * 60 + offsetMinutes) * 60_000
    const withoutOffset = iso.slice(0, iso.length - offsetMatch[0].length)
    utcMs = new Date(withoutOffset + 'Z').getTime() - offsetMs
  } else {
    // No offset → treat as UTC
    utcMs = new Date(iso).getTime()
  }

  // Shift to JST (UTC+9)
  const jstMs = utcMs + 9 * 3_600_000
  const d = new Date(jstMs)

  const year  = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day   = String(d.getUTCDate()).padStart(2, '0')
  const hours = String(d.getUTCHours()).padStart(2, '0')
  const mins  = String(d.getUTCMinutes()).padStart(2, '0')

  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${mins} JST`,
  }
}
