const JST_OFFSET_MS = 9 * 3_600_000
const TRAILING_OFFSET = /([+-])(\d{2}):(\d{2})$/

export interface JstDateTime {
  /** "2026-07-04" */
  date: string
  /** "12:00 JST" */
  time: string
}

/**
 * Converts an ISO 8601 datetime string to the JST date and time the site shows.
 * Returns null when the input is not a valid datetime.
 *
 *   "2026-07-04T12:00:00+09:00" → { date: "2026-07-04", time: "12:00 JST" }
 *   "2026-07-04T03:00:00Z"      → { date: "2026-07-04", time: "12:00 JST" }
 *
 * Input without an offset is treated as UTC.
 */
export function parseIsoToJst(iso: string): JstDateTime | null {
  const utcMs = toUtcMs(iso)
  if (Number.isNaN(utcMs)) return null

  // Shifting by +9h and reading the UTC fields gives JST wall-clock time.
  const d = new Date(utcMs + JST_OFFSET_MS)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} JST`,
  }
}

function toUtcMs(iso: string): number {
  const offset = iso.match(TRAILING_OFFSET)
  if (!offset) return new Date(iso).getTime()

  const sign = offset[1] === '+' ? 1 : -1
  const offsetMs = sign * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000
  const local = iso.slice(0, -offset[0].length)
  return new Date(`${local}Z`).getTime() - offsetMs
}
