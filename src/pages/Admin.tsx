import { useState, useCallback } from 'react'
import type { Event } from '../data/events/types'
import { API_URL, SITE_URL } from '../data/config'
import { mapRemoteEvent, mapRemoteEvents } from '../data/remoteEvents'
import { buildPatchBody, emptyForm, type EditForm } from '../utils/adminForm'
import { useSEO } from '../hooks/useSEO'
import { adminSeo } from '../seo/pages'

const ADMIN_SEO = adminSeo(SITE_URL)

// Labels say what to type. Every field is optional; emptying one clears it.
// Only changed fields are saved.
// Links must be https:// URLs. Images may also be a site path such as
// media/events/<folder>/poster.webp; the worker rejects anything else.
const TEXT_FIELDS: [keyof EditForm, string][] = [
  ['venue',           'Venue (e.g. Goblet 1-1)'],
  ['world',           'World (e.g. Mana — Titan)'],
  ['tags',            'Tags (comma-separated, e.g. Concert, Summer)'],
  ['bannerImage',     'Banner Image (https:// URL or media/events/... path)'],
  ['bannerPosition',  'Banner Position (CSS object-position, e.g. 50% 40% or center top)'],
  ['posterImage',     'Poster Image (https:// URL or media/events/... path)'],
  ['twitterLink',     'Twitter/X Link (https://x.com/...)'],
  ['streamLink',      'Stream Link (https:// URL, e.g. YouTube or Twitch)'],
  ['ticketLink',      'Ticket Link (https:// URL)'],
  ['memberIds',       'Member IDs (comma-separated numbers from src/data/members.ts, e.g. 1, 4)'],
]

const TEXTAREA_FIELDS: [keyof EditForm, string][] = [
  ['description',     'Short Description (shown on the event card)'],
  ['fullDescription', 'Full Description (shown on the event page; #hashtags become links)'],
]

export default function Admin() {
  const [apiKey, setApiKey]           = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [events, setEvents]           = useState<Event[]>([])
  const [loadError, setLoadError]     = useState('')
  const [editingSlug, setEditingSlug] = useState<string | null>(null)
  const [form, setForm]               = useState<EditForm | null>(null)
  const [saving, setSaving]           = useState(false)
  const [saveError, setSaveError]     = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  useSEO(ADMIN_SEO)

  const loadEvents = useCallback(async (key: string) => {
    setLoadError('')
    try {
      const authRes = await fetch(`${API_URL}/auth-check`, {
        headers: { 'X-API-Key': key },
      })
      if (authRes.status === 401) throw new Error('Invalid API key')
      if (authRes.status === 429) throw new Error('Too many attempts. Wait a minute and try again.')
      if (!authRes.ok) throw new Error(`HTTP ${authRes.status}`)

      const res = await fetch(`${API_URL}/events`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setEvents(mapRemoteEvents(await res.json()))
      setApiKey(key)
      setAuthenticated(true)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load events')
    }
  }, [])

  const startEdit = useCallback((event: Event) => {
    setEditingSlug(event.slug)
    setForm(emptyForm(event))
    setSaveError('')
    setSaveSuccess('')
  }, [])

  const cancelEdit = useCallback(() => {
    setEditingSlug(null)
    setForm(null)
  }, [])

  const saveEdit = useCallback(async () => {
    const original = events.find(e => e.slug === editingSlug)
    if (!editingSlug || !form || !original) return
    const patch = buildPatchBody(form, emptyForm(original))
    if (Object.keys(patch).length === 0) {
      setSaveSuccess('No changes to save.')
      setEditingSlug(null)
      setForm(null)
      return
    }
    setSaving(true)
    setSaveError('')
    setSaveSuccess('')
    try {
      const res = await fetch(`${API_URL}/events/${encodeURIComponent(editingSlug)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify(patch),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string }
        throw new Error(body.error ?? `HTTP ${res.status}`)
      }
      const updated = await res.json() as unknown
      setEvents(prev => prev.map(e =>
        e.slug === editingSlug ? mapRemoteEvent(updated) : e
      ))
      setSaveSuccess('Saved successfully.')
      setEditingSlug(null)
      setForm(null)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }, [editingSlug, form, apiKey, events])

  const setField = useCallback((field: keyof EditForm, value: string) => {
    setForm(f => f ? { ...f, [field]: value } : f)
  }, [])

  if (!authenticated) {
    return (
      <div className="max-w-sm mx-auto pt-40 px-6">
        <h1 className="font-serif text-2xl font-light mb-2 text-kanade-sand/90">Admin</h1>
        <p className="text-kanade-sand/50 text-sm mb-8">
          Enter the admin key to manage bot-created events. It is the worker's
          ADMIN_API_KEY secret (not the Discord bot's key).
        </p>
        <form
          onSubmit={e => { e.preventDefault(); loadEvents(apiKey) }}
          className="flex flex-col gap-4"
        >
          <input
            type="password"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="API Key"
            className="bg-kanade-deep border border-kanade-lavender/20 rounded-lg px-4 py-2.5 text-kanade-sand text-sm outline-none focus:border-kanade-lavender/60 transition-colors"
          />
          {loadError && (
            <p className="text-red-400 text-xs">{loadError}</p>
          )}
          <button type="submit" className="btn-primary text-xs py-2.5 px-5">
            Unlock
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-6 pt-32 pb-24">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-serif text-2xl font-light text-kanade-sand/90">Admin — Events</h1>
        <span className="text-kanade-sand/30 text-xs">{events.length} event{events.length !== 1 ? 's' : ''}</span>
      </div>

      {saveSuccess && (
        <p className="text-emerald-400 text-xs mb-6">{saveSuccess}</p>
      )}

      {events.length === 0 && (
        <div className="card text-center py-16">
          <p className="text-kanade-sand/40 text-sm">No bot-created events yet.</p>
        </div>
      )}

      <div className="flex flex-col gap-6">
        {events.map(event => (
          <div key={event.slug} className="card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-serif text-base font-light text-kanade-sand/90">{event.title}</p>
                <p className="text-kanade-sand/40 text-xs mt-1">
                  {event.date} · {event.time} · <span className="font-mono">{event.slug}</span>
                </p>
                {event.venue && (
                  <p className="text-kanade-sand/50 text-xs mt-0.5">{event.venue}{event.world ? ` — ${event.world}` : ''}</p>
                )}
              </div>
              {editingSlug !== event.slug && (
                <button
                  onClick={() => startEdit(event)}
                  className="btn-primary text-xs py-1.5 px-4 shrink-0"
                >
                  Edit
                </button>
              )}
            </div>

            {editingSlug === event.slug && form !== null && (
              <div className="mt-6 flex flex-col gap-4 border-t border-kanade-lavender/10 pt-5">
                {TEXTAREA_FIELDS.map(([field, label]) => (
                  <label key={field} className="flex flex-col gap-1.5">
                    <span className="text-kanade-sand/50 text-xs tracking-wide">{label}</span>
                    <textarea
                      value={form[field]}
                      onChange={e => setField(field, e.target.value)}
                      rows={field === 'fullDescription' ? 5 : 2}
                      className="bg-kanade-deep border border-kanade-lavender/20 rounded-lg px-3 py-2 text-kanade-sand text-sm outline-none focus:border-kanade-lavender/60 resize-y transition-colors"
                    />
                  </label>
                ))}

                {TEXT_FIELDS.map(([field, label]) => (
                  <label key={field} className="flex flex-col gap-1.5">
                    <span className="text-kanade-sand/50 text-xs tracking-wide">{label}</span>
                    <input
                      type="text"
                      value={form[field]}
                      onChange={e => setField(field, e.target.value)}
                      className="bg-kanade-deep border border-kanade-lavender/20 rounded-lg px-3 py-2 text-kanade-sand text-sm outline-none focus:border-kanade-lavender/60 transition-colors"
                    />
                  </label>
                ))}

                {saveError && (
                  <p className="text-red-400 text-xs">{saveError}</p>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    onClick={saveEdit}
                    disabled={saving}
                    className="btn-primary text-xs py-2 px-5 disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="glass text-kanade-sand/70 hover:text-kanade-sand text-xs py-2 px-5 rounded-full transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
