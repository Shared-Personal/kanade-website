/**
 * Returns the URL unchanged if it is an absolute http(s) URL, otherwise undefined.
 * Use for any externally sourced link rendered as an href (e.g. bot-synced events),
 * so values like `javascript:` or `data:` can never become clickable.
 */
export function safeExternalUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const { protocol } = new URL(url)
    return protocol === 'https:' || protocol === 'http:' ? url : undefined
  } catch {
    return undefined
  }
}
