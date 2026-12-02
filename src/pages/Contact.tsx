import { useCallback, useRef, useState } from 'react'
import { useSEO } from '../hooks/useSEO'
import { Send, XIcon, Mail, MessageSquare, CheckCircle } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useInView } from '../hooks/useInView'

import { TWITTER_URL, CONTACT_EMAIL, SITE_URL, TURNSTILE_SITE_KEY } from '../data/config'
import { contactSeo } from '../seo/pages'
import {
  CHARACTER_NAME_MAX, EMPTY_CONTACT_FORM, buildContactPayload, validateContactForm,
  type ContactError, type ContactErrors, type ContactField, type ContactForm,
} from '../utils/contactForm'
import { sendContact, type SendResult } from '../utils/sendContact'
import { Turnstile, type TurnstileHandle } from '../components/Turnstile'

type FormState = 'idle' | 'sending' | 'success'
type SendError = Exclude<SendResult, 'ok'>

type FieldChange = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>

function ContactCard({
  icon,
  label,
  value,
  note,
  href,
}: {
  icon: React.ReactNode
  label: string
  value: string
  note?: string
  href?: string
}) {
  const content = (
    <div className={`card flex items-center gap-4 group${href ? ' cursor-pointer' : ''}`}>
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-kanade-blush/20 to-kanade-lavender/20
                      flex items-center justify-center flex-shrink-0 text-kanade-lavender
                      group-hover:from-kanade-blush/40 group-hover:to-kanade-lavender/40 transition-all duration-300">
        {icon}
      </div>
      <div>
        <p className="text-kanade-sand/40 text-xs tracking-widest uppercase">{label}</p>
        <p className="text-kanade-cream text-sm mt-0.5 group-hover:text-kanade-blush transition-colors">{value}</p>
        {note && <p className="text-kanade-sand/50 text-xs mt-1 leading-relaxed">{note}</p>}
      </div>
    </div>
  )

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    )
  }
  return content
}

function SuccessMessage({ hasEmail, onReset }: { hasEmail: boolean; onReset: () => void }) {
  const { t } = useLang()
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center gap-4" role="status">
      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-kanade-blush/30 to-kanade-lavender/30
                      flex items-center justify-center">
        <CheckCircle size={28} className="text-kanade-blush" />
      </div>
      <h3 className="font-serif text-xl text-kanade-cream font-light">
        {t('送信しました', 'Message sent')}
      </h3>
      <p className="text-kanade-sand/70 text-sm max-w-xs">
        {hasEmail
          ? t('ありがとうございます。返信が必要な場合はメールでご連絡します。', "Thank you! If a reply is needed, we'll get back to you by email.")
          : t('ありがとうございます。必要に応じてゲーム内でご連絡します。', "Thank you! If needed, we'll reach out to you in game.")}
      </p>
      <button onClick={onReset} className="btn-ghost mt-2">
        {t('もう一件送る', 'Send Another')}
      </button>
    </div>
  )
}

function fieldClass(errors: ContactErrors, field: ContactField): string {
  return `w-full glass rounded-xl px-4 py-3 text-sm text-kanade-cream placeholder-kanade-sand/30
     border transition-all duration-200 outline-none
     focus:border-kanade-lavender/60 focus:shadow-lg focus:shadow-kanade-lavender/10
     ${errors[field]
       ? 'border-kanade-rose/60 bg-kanade-rose/5'
       : 'border-white/10 hover:border-white/20'}`
}

const LABEL_CLASS = 'block text-xs tracking-widest uppercase text-kanade-sand/70 mb-1.5'

/** Localized text for a field's validation error code. */
function useErrorText() {
  const { t } = useLang()
  return (field: ContactField, error: ContactError): string => {
    switch (field) {
      case 'characterName':
        return error === 'invalid'
          ? t('姓と名を半角英字・スペース区切り、21文字以内で入力してください（例: Kanade Hoshino）', 'Enter first and last name in English letters with a space between, 21 characters max (e.g. Kanade Hoshino)')
          : t('キャラクター名は必須です', 'Character name is required')
      case 'world':
        return error === 'invalid'
          ? t('ワールド名をスペースや記号なしで入力してください（例: チョコボ / Chocobo）', 'Enter the world name without spaces or symbols (e.g. Chocobo / チョコボ)')
          : t('ワールド名は必須です', 'World is required')
      case 'subject': return t('件名は必須です', 'Subject is required')
      case 'message': return t('メッセージは必須です', 'Message is required')
      case 'email':
        return error === 'invalid'
          ? t('有効なメールアドレスを入力してください', 'Enter a valid email')
          : t('返信をご希望の場合はメールアドレスが必要です', 'An email address is needed so we can reply')
    }
  }
}

function FieldError({ field, errors }: { field: ContactField; errors: ContactErrors }) {
  const errorText = useErrorText()
  const error = errors[field]
  if (!error) return null
  return (
    <p id={`${field}-error`} role="alert" className="text-kanade-rose/80 text-xs mt-1">
      {errorText(field, error)}
    </p>
  )
}

/** aria props that tie an input to its error message. */
function errorAria(errors: ContactErrors, field: ContactField) {
  return {
    'aria-invalid': !!errors[field],
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  }
}

function useSendErrorText() {
  const { t } = useLang()
  return (error: SendError): string => {
    switch (error) {
      case 'invalid':      return t('入力内容をご確認のうえ、もう一度お試しください', 'Please check the form and try again')
      case 'verifyFailed': return t('認証に失敗しました。もう一度お試しください', 'Verification failed, please try again')
      case 'rateLimited':  return t('送信回数が多すぎます。1分ほどお待ちください', 'Too many messages, please wait a minute')
      case 'failed':       return t('送信できませんでした。時間をおいて再度お試しください', 'Could not send, please try again later')
    }
  }
}

function MessageForm({
  form,
  errors,
  sending,
  canSend,
  sendError,
  honeypotRef,
  turnstile,
  onChange,
  onSubmit,
}: {
  form: ContactForm
  errors: ContactErrors
  sending: boolean
  canSend: boolean
  sendError: SendError | null
  honeypotRef: React.RefObject<HTMLInputElement>
  turnstile: React.ReactNode
  onChange: (e: FieldChange) => void
  onSubmit: (e: React.FormEvent) => void
}) {
  const { t } = useLang()
  const sendErrorText = useSendErrorText()

  return (
    <form onSubmit={onSubmit} noValidate className="relative flex flex-col gap-5">
      <h2 className="font-serif text-xl text-kanade-cream/80 font-light mb-1">
        {t('メッセージを送る', 'Send a Message')}
      </h2>

      {/* Honeypot: hidden from people and screen readers; bots that fill it are dropped. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 w-px h-px overflow-hidden">
        <label>
          Website
          <input ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-[1.6fr_1fr]">
        <div>
          <label htmlFor="contact-characterName" className={LABEL_CLASS}>
            {t('キャラクター名', 'Character Name')}
          </label>
          <input
            id="contact-characterName"
            type="text"
            name="characterName"
            value={form.characterName}
            onChange={onChange}
            placeholder="Kanade Hoshino"
            className={fieldClass(errors, 'characterName')}
            autoComplete="off"
            spellCheck={false}
            maxLength={CHARACTER_NAME_MAX + 4}
            {...errorAria(errors, 'characterName')}
          />
          <FieldError field="characterName" errors={errors} />
        </div>

        <div>
          <label htmlFor="contact-world" className={LABEL_CLASS}>
            {t('ワールド', 'World')}
          </label>
          <input
            id="contact-world"
            type="text"
            name="world"
            value={form.world}
            onChange={onChange}
            placeholder="Chocobo"
            className={fieldClass(errors, 'world')}
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            {...errorAria(errors, 'world')}
          />
          <FieldError field="world" errors={errors} />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-kanade-sand/80 cursor-pointer select-none">
        <input
          type="checkbox"
          name="wantsReply"
          checked={form.wantsReply}
          onChange={onChange}
          className="w-4 h-4 accent-kanade-lavender"
        />
        {t('返信を希望する', "I'd like a reply")}
      </label>

      <div>
        <label htmlFor="contact-email" className={LABEL_CLASS}>
          {t('メールアドレス', 'Email')}
          <span className="normal-case tracking-normal text-kanade-sand/40 ml-2">
            {form.wantsReply
              ? t('（返信に必須）', '(required for a reply)')
              : t('（任意）', '(optional)')}
          </span>
        </label>
        <input
          id="contact-email"
          type="email"
          name="email"
          value={form.email}
          onChange={onChange}
          placeholder="your@email.com"
          className={fieldClass(errors, 'email')}
          autoComplete="email"
          maxLength={254}
          required={form.wantsReply}
          {...errorAria(errors, 'email')}
        />
        <FieldError field="email" errors={errors} />
      </div>

      <div>
        <label htmlFor="contact-subject" className={LABEL_CLASS}>
          {t('件名', 'Subject')}
        </label>
        <select
          id="contact-subject"
          name="subject"
          value={form.subject}
          onChange={onChange}
          className={`${fieldClass(errors, 'subject')} appearance-none [&>option]:bg-kanade-deep [&>option]:text-kanade-cream`}
          {...errorAria(errors, 'subject')}
        >
          <option value="" disabled>{t('トピックを選択…', 'Select a topic…')}</option>
          <option value="Event Inquiry">{t('イベントのお問い合わせ', 'Event Inquiry')}</option>
          <option value="Collaboration">{t('コラボレーション',       'Collaboration')}</option>
          <option value="Fan Message">{t('ファンメッセージ',         'Fan Message')}</option>
          <option value="General Question">{t('一般的なご質問',       'General Question')}</option>
          <option value="Other">{t('その他',                         'Other')}</option>
        </select>
        <FieldError field="subject" errors={errors} />
      </div>

      <div>
        <label htmlFor="contact-message" className={LABEL_CLASS}>
          {t('メッセージ', 'Message')}
        </label>
        <textarea
          id="contact-message"
          name="message"
          value={form.message}
          onChange={onChange}
          placeholder={t('メッセージをここに入力してください…', 'Write your message here…')}
          rows={5}
          className={`${fieldClass(errors, 'message')} resize-none`}
          maxLength={2000}
          {...errorAria(errors, 'message')}
        />
        <FieldError field="message" errors={errors} />
      </div>

      {turnstile}

      {sendError && (
        <p role="alert" className="text-kanade-rose/80 text-sm">{sendErrorText(sendError)}</p>
      )}

      <button
        type="submit"
        disabled={!canSend || sending}
        className="btn-primary self-end inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {sending ? t('送信中…', 'Sending…') : t('送信する', 'Send Message')}
        <Send size={14} />
      </button>
    </form>
  )
}

const CONTACT_SEO = contactSeo(SITE_URL)

export default function Contact() {
  useSEO(CONTACT_SEO)
  const [form,      setForm]      = useState<ContactForm>(EMPTY_CONTACT_FORM)
  const [status,    setStatus]    = useState<FormState>('idle')
  const [errors,    setErrors]    = useState<ContactErrors>({})
  const [token,     setToken]     = useState('')
  const [sendError, setSendError] = useState<SendError | null>(null)
  const turnstileRef = useRef<TurnstileHandle>(null)
  const honeypotRef  = useRef<HTMLInputElement>(null)
  const { t } = useLang()
  const { ref: headerRef, inView: headerInView } = useInView()
  const { ref: leftRef,   inView: leftInView }   = useInView({ threshold: 0.1 })
  const { ref: rightRef,  inView: rightInView }  = useInView({ threshold: 0.1 })

  const clearToken = useCallback(() => setToken(''), [])

  const handleChange = (e: FieldChange) => {
    const target = e.target
    const value = target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value
    setForm(prev => ({ ...prev, [target.name]: value }))
    // Ticking or unticking "I'd like a reply" changes whether email is required.
    const affected = (target.name === 'wantsReply' ? 'email' : target.name) as ContactField
    if (errors[affected]) setErrors(prev => ({ ...prev, [affected]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next = validateContactForm(form)
    setErrors(next)
    if (Object.keys(next).length > 0 || !token) return

    setStatus('sending')
    setSendError(null)
    const result = await sendContact(buildContactPayload(form, {
      turnstileToken: token,
      website: honeypotRef.current?.value ?? '',
    }))
    if (result === 'ok') {
      setStatus('success')
      return
    }
    // Turnstile tokens are single-use: get a fresh one before the next try.
    setStatus('idle')
    setSendError(result)
    setToken('')
    turnstileRef.current?.reset()
  }

  const startOver = () => {
    setForm(EMPTY_CONTACT_FORM)
    setErrors({})
    setSendError(null)
    setToken('')
    setStatus('idle')
  }

  return (
    <>
      <section className="pt-32 pb-12 px-6 text-center">
        <div ref={headerRef} className={`reveal-up${headerInView ? ' is-visible' : ''}`}>
          <p className="text-kanade-lavender/80 tracking-[0.4em] text-xs uppercase mb-4 font-sans">
            {t('お問い合わせ', 'Get in Touch')}
          </p>
          <h1 className="section-title">{t('コンタクト', 'Contact')}</h1>
          <div className="section-divider" />
          <p className="text-kanade-sand/70 max-w-xl mx-auto text-sm leading-relaxed">
            {t(
              'コラボのご相談、ご質問、または気軽なご挨拶など、お気軽にご連絡ください。',
              'Want to collaborate, ask a question, or just say hello? We\'d love to hear from you.'
            )}
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 pb-24 grid md:grid-cols-[1fr_1.6fr] gap-10">
        <div
          ref={leftRef}
          className={`flex flex-col gap-4 reveal-left${leftInView ? ' is-visible' : ''}`}
        >
          <h2 className="font-serif text-xl text-kanade-cream/80 font-light mb-2">
            {t('連絡先', 'Reach Us')}
          </h2>

          <ContactCard
            icon={<XIcon size={18} />}
            label="X / Twitter"
            value="@FF14_Kanade2020"
            href={TWITTER_URL}
          />
          <ContactCard
            icon={<Mail size={18} />}
            label={t('メール', 'Email')}
            value={CONTACT_EMAIL}
            href={`mailto:${CONTACT_EMAIL}`}
          />
          <ContactCard
            icon={<MessageSquare size={18} />}
            label={t('ゲーム内', 'In-game')}
            value="KANADE FC · Chocobo"
            note={t(
              'イベント会場でお会いしましょう。メッセージはフォームまたはXからお願いします。',
              'Find us at our events. For messages, please use the form or X.',
            )}
          />

          <div className="card mt-4">
            <p className="text-kanade-sand/70 text-xs leading-relaxed">
              {t(
                '通常2〜3日以内にご返信いたします。急ぎのイベントに関するお問い合わせは、X（旧Twitter）からご連絡いただくと最も早く対応できます。',
                'We typically respond within 2–3 days. For urgent event inquiries, reaching us on X/Twitter is the fastest way to get a reply.'
              )}
            </p>
          </div>
        </div>

        <div
          ref={rightRef}
          className={`card reveal-right${rightInView ? ' is-visible' : ''}`}
        >
          {status === 'success' ? (
            <SuccessMessage hasEmail={form.email.trim() !== ''} onReset={startOver} />
          ) : (
            <MessageForm
              form={form}
              errors={errors}
              sending={status === 'sending'}
              canSend={token !== ''}
              sendError={sendError}
              honeypotRef={honeypotRef}
              turnstile={TURNSTILE_SITE_KEY
                ? <Turnstile ref={turnstileRef} siteKey={TURNSTILE_SITE_KEY} onToken={setToken} onClear={clearToken} />
                : null}
              onChange={handleChange}
              onSubmit={handleSubmit}
            />
          )}
        </div>
      </div>
    </>
  )
}
