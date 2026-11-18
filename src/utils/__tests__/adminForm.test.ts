import { describe, it, expect } from 'vitest'
import { buildPatchBody, type EditForm } from '../adminForm'

const FILLED: EditForm = {
  description: ' Short ',
  fullDescription: 'Long',
  venue: 'Goblet 1-1',
  world: 'Mana — Titan',
  tags: 'Concert, , Summer ',
  bannerImage: 'https://example.com/b.webp',
  bannerPosition: '50% 40%',
  posterImage: 'https://example.com/p.webp',
  twitterLink: 'https://x.com/a',
  streamLink: 'https://youtube.com/a',
  ticketLink: 'https://tickets.example.com',
  memberIds: '1, x, 3',
}

describe('buildPatchBody', () => {
  it('trims text and parses list fields', () => {
    const body = buildPatchBody(FILLED)
    expect(body.description).toBe('Short')
    expect(body.tags).toEqual(['Concert', 'Summer'])
    expect(body.memberIds).toEqual([1, 3])
  })

  it('sends empty strings for cleared fields so the server clears them', () => {
    const body = buildPatchBody({ ...FILLED, ticketLink: '', streamLink: '   ', posterImage: '' })
    expect(body).toHaveProperty('ticketLink', '')
    expect(body).toHaveProperty('streamLink', '')
    expect(body).toHaveProperty('posterImage', '')
  })

  it('sends empty arrays for cleared list fields', () => {
    const body = buildPatchBody({ ...FILLED, tags: '', memberIds: '' })
    expect(body.tags).toEqual([])
    expect(body.memberIds).toEqual([])
  })
})
