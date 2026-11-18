/** decodeURIComponent, but returns null instead of throwing on malformed escapes like "%E0%A4%A". */
export function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}
