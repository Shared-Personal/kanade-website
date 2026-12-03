import { useEffect, useState } from 'react'

/**
 * Whether `query` matches. False in prerendered HTML and on the first render (so
 * hydration matches the HTML), then the real value.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(query)
    // Not useSyncExternalStore: its post-hydration update is urgent, and lands while
    // the lazy page's Suspense boundary is still hydrating, which throws away the
    // prerendered HTML (React error #421). An effect's update waits for hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMatches(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}
