import { describe, it, expect } from 'vitest'
import { readBodyCapped } from '../readBody'

/** A chunked request: a streamed body and no Content-Length header. */
function chunked(chunks: Uint8Array[]): { request: Request; pulled: () => number } {
  let pulled = 0
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulled < chunks.length) controller.enqueue(chunks[pulled++])
      else controller.close()
    },
  })
  const request = new Request('https://api.example.com/x', { method: 'POST', body, duplex: 'half' } as RequestInit)
  return { request, pulled: () => pulled }
}

describe('readBodyCapped', () => {
  it('returns the whole body when it fits', async () => {
    const body = await readBodyCapped(new Request('https://x/', { method: 'POST', body: 'hello' }), 10)
    expect(new TextDecoder().decode(body!)).toBe('hello')
  })

  it('joins a chunked body', async () => {
    const { request } = chunked([new Uint8Array([1, 2]), new Uint8Array([3])])
    expect(Array.from((await readBodyCapped(request, 10))!)).toEqual([1, 2, 3])
  })

  it('rejects a declared Content-Length over the cap without reading', async () => {
    const request = new Request('https://x/', { method: 'POST', body: 'hi', headers: { 'Content-Length': '999' } })
    expect(await readBodyCapped(request, 10)).toBeNull()
  })

  it('stops reading a chunked body as soon as it passes the cap', async () => {
    const big = new Uint8Array(8)
    const { request, pulled } = chunked([big, big, big, big, big, big])
    expect(await readBodyCapped(request, 10)).toBeNull()
    expect(pulled()).toBeLessThan(6) // never drained the rest of the stream
  })

  it('returns an empty body for a request without one', async () => {
    expect((await readBodyCapped(new Request('https://x/'), 10))!.byteLength).toBe(0)
  })
})
