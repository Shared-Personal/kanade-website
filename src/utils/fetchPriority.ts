/**
 * The <img fetchpriority> attribute, for spreading onto an image: `<img {...fetchPriority('high')} />`.
 *
 * React 18 only passes it through in lowercase (the camelCase `fetchPriority` prop is React 19
 * and makes React 18 warn and drop it), while the type definitions only know the camelCase name.
 * Remove this when upgrading to React 19 and write `fetchPriority="high"` instead.
 */
export function fetchPriority(priority: 'high' | 'low' | 'auto'): object {
  return { fetchpriority: priority }
}
