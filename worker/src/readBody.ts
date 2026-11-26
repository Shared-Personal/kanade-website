/**
 * Reads a request body, giving up as soon as it passes `maxBytes`.
 *
 * Content-Length is checked first, but a chunked request has none (and the header
 * can lie), so the stream is also counted while it is read. Nothing beyond
 * `maxBytes` is ever held in memory. Returns null when the body is too large.
 */
export async function readBodyCapped(request: Request, maxBytes: number): Promise<Uint8Array | null> {
  const declared = Number(request.headers.get('Content-Length') ?? '0')
  if (declared > maxBytes) return null
  if (!request.body) return new Uint8Array(0)

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }

  const body = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}
