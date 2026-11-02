const SEPARATOR = ' — '

/** Parse "Goblet 1-1 — Mana — Titan" → venue="Goblet 1-1", world="Mana — Titan" */
export function splitLocation(location: string | undefined): { venue: string; world: string } {
  if (!location) return { venue: '', world: '' }
  const idx = location.indexOf(SEPARATOR)
  if (idx === -1) return { venue: location.trim(), world: '' }
  return {
    venue: location.slice(0, idx).trim(),
    world: location.slice(idx + SEPARATOR.length).trim(),
  }
}
