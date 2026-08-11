export interface TextSegment {
  type: 'text'
  value: string
}

export interface HashtagSegment {
  type: 'hashtag'
  /** The hashtag including its leading '#', as written in the source text. */
  value: string
  /** The tag without '#', used to build the X hashtag search URL. */
  tag: string
  href: string
}

export type Segment = TextSegment | HashtagSegment

/** Matches a '#' followed by word characters, including Japanese text.
 *  Excludes ASCII punctuation and whitespace so trailing 様/（ etc. end the tag.
 */
const HASHTAG_PATTERN = /#([^\s#!"$%&'()*+,./:;<=>?@[\\\]^`{|}~、。（）「」]+)/gu

export function hashtagUrl(tag: string): string {
  return `https://x.com/hashtag/${encodeURIComponent(tag)}?src=hashtag_click`
}

/** Splits text into plain-text and hashtag segments so hashtags can be rendered as links. */
export function parseHashtags(text: string): Segment[] {
  const segments: Segment[] = []
  let lastIndex = 0

  for (const match of text.matchAll(HASHTAG_PATTERN)) {
    const start = match.index
    if (start > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, start) })
    }
    const tag = match[1]
    segments.push({ type: 'hashtag', value: match[0], tag, href: hashtagUrl(tag) })
    lastIndex = start + match[0].length
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) })
  }
  return segments
}
