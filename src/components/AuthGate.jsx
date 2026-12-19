import React, { useState, useEffect, useRef } from 'react'
import { Link, TextReveal } from '../motion'
import { isAuthRetryableFetchError } from '@supabase/auth-js'
import { supabase, signInWithEmail, signInWithProvider } from '../lib/auth'
import { AUTH_STORAGE_KEY } from '../lib/supabaseClient'
import { COLORS, SHAPE } from '../lib/theme'
import { useI18n } from '../i18n/I18nProvider'
import { errorText } from '../i18n/errorText';
import LanguageToggle from './LanguageToggle'
import { BrandMark } from './FlaconMark'
import { Photo } from '../site/Imagery'
import { ROOMS } from '../site/RoomsGrid'
import WorkedExample from './WorkedExample'
import RoomGatePreview, { RoomGateSummary } from './RoomGatePreview'
import { tabFromPath } from '../routes'
import { localePath } from '../site/meta'
import { homeBottle } from '../site/benchFigures'

// The room this gate guards, when the visitor followed a link into one
// (web enhancements, phase 4): the tab's id where it matches a room in the
// home grid's copy, else null and the gate stays generic.
const GATE_ROOMS = { calculator: 'bench', journal: 'journal', wardrobe: 'wardrobe', atlas: 'atlas', nose: 'nose', salon: 'salon' }
function gateRoomForPath(pathname) {
  return GATE_ROOMS[tabFromPath(pathname, undefined)] || null
}

// The page the visitor came from on this site, if it is another page.
function sameSiteReferrer() {
  try {
    const from = new URL(document.referrer)
    if (from.origin !== location.origin || from.pathname === location.pathname) return null
    return from.pathname + from.search
  } catch { return null }
}

// The session saved by the last visit, read synchronously so a returning user
// sees the app on first render. getSession() below still confirms it — and
// refreshes an expired token, a network round trip we no longer wait on; if
// the refresh fails, the auth listener signs the user out.
function storedSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY))
    return saved?.user && saved?.access_token ? saved : null
  } catch {
    return null
  }
}

export default function AuthGate({ children }) {
  const { t, locale } = useI18n()
  const [session, setSession] = useState(storedSession)
  const [backTo] = useState(() => sameSiteReferrer())
  const [gateRoom] = useState(() => gateRoomForPath(location.pathname))
  const [bottle] = useState(() => gateRoom === 'bench' ? homeBottle(location.search) : null)
  const [loading, setLoading] = useState(() => !session)
  const inboxRef = useRef(null)
  const [email, setEmail] = useState('')
  const [sentMagicLink, setSentMagicLink] = useState(false)
  // The form (and its focused button) is replaced by "Check your inbox":
  // move focus there so screen readers announce it.
  useEffect(() => { if (sentMagicLink) inboxRef.current?.focus() }, [sentMagicLink])
  const [errorMsg, setErrorMsg] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    // Check active sessions
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      // No connection (e.g. at the bench): keep the saved session instead of
      // signing out; the token refreshes once the connection is back.
      if (error && isAuthRetryableFetchError(error)) {
        setLoading(false)
        return
      }
      setSession(session)
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      await signInWithEmail(email)
      setSentMagicLink(true)
    } catch (err) {
      setErrorMsg(errorText(t, err, 'auth.sendFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleOAuth = async (provider) => {
    setErrorMsg(null)
    try {
      await signInWithProvider(provider)
    } catch (err) {
      setErrorMsg(err.message || t('auth.oauthFailed', { provider }))
    }
  }

  const oauthBtn = {
    borderColor: COLORS.field,
    color: COLORS.ink,
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-sm"
        style={{ background: COLORS.paper, color: COLORS.inkSoft }}>
        {t('auth.loading')}
      </div>
    )
  }

  if (!session) {
    return (
      <div className="relative min-h-screen flex flex-col" style={{ background: COLORS.paper }}>
        {/* No strip of its own: it floats over the page so the photo runs to the top. */}
        <header className="k-signin-head absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 sm:px-8 lg:px-14 py-4">
          <Link to={localePath(locale, '/')} aria-label={t('site.nav.home')} className="inline-flex items-center min-h-[44px]">
            <BrandMark locale={locale} tagline={false} height={30} />
          </Link>
          <LanguageToggle />
        </header>

        {/* The room's own photo beside the form, the example card over it on wide screens (home v2's look). */}
        <main className="k-signin flex-1">
          <Photo name={ROOMS.find((r) => r.id === gateRoom)?.photo ?? 'kitchen-pour'} priority ratio="auto"
            sizes="(min-width: 768px) 55vw, 100vw" className="k-signin-photo" />
          <div className="k-signin-form px-4 sm:px-8 lg:px-14 py-8 md:py-14">
            <div className="w-full max-w-sm">
              <div data-room-gate={gateRoom || undefined}>
                <TextReveal as="h1" eager text={t(gateRoom ? `site.compounding.rooms.${gateRoom}.name` : 'auth.heading')}
                  className="k-signin-title" style={{ color: COLORS.ink }} />
                {gateRoom && (
                  <>
                    <p className="mt-1 text-sm" style={{ color: COLORS.inkSoft }}>
                      <bdi lang={locale === 'ar' ? 'en' : 'ar'}>{t(`site.compounding.rooms.${gateRoom}.other`)}</bdi>
                    </p>
                    <p className="mt-2 text-sm" style={{ color: COLORS.inkSoft }}>{t(`site.compounding.rooms.${gateRoom}.line`)}</p>
                    <RoomGateSummary roomId={gateRoom} bottle={bottle} />
                  </>
                )}
              </div>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: COLORS.inkSoft }}>
                {gateRoom && <>{t('auth.heading')}{' '}</>}
                {t('auth.lead')}
              </p>

              {errorMsg && (
                <div role="alert" className={`mt-6 p-3 text-xs font-mono ${SHAPE.control}`} style={{ border: `1px solid ${COLORS.danger}`, color: COLORS.danger, background: COLORS.dangerBg }}>
                  {errorMsg}
                </div>
              )}

              {sentMagicLink ? (
                <div className="mt-8">
                  <h2 ref={inboxRef} tabIndex={-1} className="font-serif italic rtl:not-italic text-xl mb-2" style={{ color: COLORS.forestDeep }}>{t('auth.checkInbox')}</h2>
                  <p className="text-sm mb-4" style={{ color: COLORS.inkSoft }}>
                    {t('auth.sentLinkTo')} <span dir="ltr" style={{ color: COLORS.ink }}>{email}</span>.
                  </p>
                  <button
                    onClick={() => setSentMagicLink(false)}
                    className="text-sm underline min-h-[44px]"
                    style={{ color: COLORS.actionText }}
                  >
                    {t('auth.useDifferent')}
                  </button>
                </div>
              ) : (
                <>
                  {/* OAuth Providers */}
                  <div className="mt-8">
                    <button
                      onClick={() => handleOAuth('google')}
                      className={`w-full min-h-[48px] px-4 border text-sm transition-colors ${SHAPE.control}`}
                      style={oauthBtn}
                    >
                      {t('auth.continueGoogle')}
                    </button>
                  </div>

                  <div className="flex items-center my-6">
                    <div className="flex-grow border-t" style={{ borderColor: COLORS.line }}></div>
                    <span className="px-3 text-xs" style={{ color: COLORS.dim }}>{t('auth.orMagicLink')}</span>
                    <div className="flex-grow border-t" style={{ borderColor: COLORS.line }}></div>
                  </div>

                  {/* Magic Link Form */}
                  <form onSubmit={handleEmailSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="auth-email" className="block text-xs mb-1.5" style={{ color: COLORS.inkSoft }}>
                        {t('auth.emailLabel')}
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t('auth.emailPlaceholder')}
                        dir="ltr"
                        autoComplete="email"
                        className={`w-full px-3 min-h-[48px] text-base focus:outline-none focus:ring-2 ${SHAPE.control}`}
                        style={{ background: COLORS.cardHi, border: `1px solid ${COLORS.field}`, color: COLORS.ink }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className={`w-full min-h-[48px] px-4 text-sm font-semibold transition-colors ${SHAPE.control} ${submitting ? "bg-[var(--c-sand)] text-[var(--c-dim)]" : "bg-[var(--c-amber)] text-[var(--c-on-amber)] hover:bg-[var(--c-action-hover)]"}`}
                    >
                      {submitting ? t('auth.sendingLink') : t('auth.sendLink')}
                    </button>
                  </form>
                </>
              )}

              {/* Back where you came from on this site, else Home (audit L3; it said "Back to the guides" from anywhere). */}
              {backTo
                ? <a href={backTo} data-auth-back className="tap inline-flex items-center mt-5 -mb-3 text-sm hover:underline" style={{ color: COLORS.amberDeep }}>{t('auth.back')}</a>
                : <Link to={localePath(locale, '/')} data-auth-back className="tap inline-flex items-center mt-5 -mb-3 text-sm hover:underline" style={{ color: COLORS.amberDeep }}>{t('auth.home')}</Link>}
            </div>
          </div>

          <div className="k-signin-card px-4 sm:px-8 pb-10 md:p-0">
            {gateRoom ? <RoomGatePreview roomId={gateRoom} bottle={bottle} /> : <WorkedExample />}
          </div>
        </main>
      </div>
    )
  }

  // App passes children as a render-prop function: <AuthGate>{(user) => ...}</AuthGate>.
  return typeof children === 'function' ? children(session.user) : children
}
