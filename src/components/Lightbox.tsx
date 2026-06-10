import { useCallback, useEffect, useRef, useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

interface LightboxProps {
  images: string[]
  alts?: string[]
  startIndex: number
  onClose: () => void
}

export default function Lightbox({ images, alts, startIndex, onClose }: LightboxProps) {
  const [index, setIndex]        = useState(startIndex)
  const { t }                    = useLang()
  const closeRef                 = useRef<HTMLButtonElement>(null)
  const dialogRef                = useRef<HTMLDivElement>(null)
  const previousFocusRef         = useRef<HTMLElement | null>(null)

  const prev = useCallback(() => setIndex(i => (i - 1 + images.length) % images.length), [images.length])
  const next = useCallback(() => setIndex(i => (i + 1) % images.length), [images.length])

  // Save previously focused element, move focus into dialog on open, restore on close.
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement
    closeRef.current?.focus()
    return () => {
      previousFocusRef.current?.focus()
    }
  }, [])

  // Keyboard navigation + focus trap (Tab cycles within the dialog).
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     onClose()
      if (e.key === 'ArrowLeft')  prev()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([tabindex="-1"]), [href], [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose, prev, next])

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('画像ビューアー', 'Image viewer')}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
    >
      {/* Click-outside-to-close backdrop. tabIndex={-1} keeps it out of the tab order —
          keyboard users close via Escape or the labelled close button. Positioned content
          (relative img, absolute buttons) paints above it, so only true backdrop clicks land here. */}
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('閉じる', 'Close')}
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <button
        ref={closeRef}
        onClick={onClose}
        className="absolute top-4 right-4 glass rounded-full p-2 text-white/60 hover:text-white transition-colors"
        aria-label={t('閉じる', 'Close')}
      >
        <X size={20} />
      </button>

      {images.length > 1 && (
        <button
          onClick={prev}
          className="absolute left-4 md:left-10 glass rounded-full p-2 text-white/60 hover:text-white transition-colors"
          aria-label={t('前の画像', 'Previous image')}
        >
          <ChevronLeft size={24} />
        </button>
      )}

      <img
        src={images[index]}
        alt={t(`画像 ${index + 1} / ${images.length}`, `Image ${index + 1} of ${images.length}`)}
        decoding="async"
        className="relative max-h-[90vh] max-w-[90vw] rounded-xl shadow-2xl object-contain"
      />

      {images.length > 1 && (
        <button
          onClick={next}
          className="absolute right-4 md:right-10 glass rounded-full p-2 text-white/60 hover:text-white transition-colors"
          aria-label={t('次の画像', 'Next image')}
        >
          <ChevronRight size={24} />
        </button>
      )}

      {images.length > 1 && (
        <div className="absolute bottom-4 flex gap-2">
          {images.map((_src, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`w-2 h-2 rounded-full transition-all duration-200 ${
                i === index ? 'bg-kanade-blush scale-125' : 'bg-kanade-sand/40 hover:bg-kanade-sand/70'
              }`}
              aria-label={alts?.[i] ?? `${t('画像', 'Image')} ${i + 1}`}
            />
          ))}
        </div>
      )}

      <p className="absolute bottom-4 right-4 text-white/30 text-xs" aria-hidden="true">
        {index + 1} / {images.length}
      </p>
    </div>
  )
}
