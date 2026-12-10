import React, { useState, useEffect, useRef } from 'react'
import { Link } from '../motion'
import { isAuthRetryableFetchError } from '@supabase/auth-js'
import { supabase, signInWithEmail, signInWithProvider } from '../lib/auth'
import { AUTH_STORAGE_KEY } from '../lib/supabaseClient'
import { COLORS } from '../lib/theme'
import { useI18n } from '../i18n/I18nProvider'
import { errorText } from '../i18n/errorText';
import LanguageToggle from './LanguageToggle'
import { BrandMark } from './FlaconMark'
import { IconArrow, IconCheck } from './icons'
import WorkedExample from './WorkedExample'
import { localePath } from '../site/meta'
import { Photo } from '../site/Imagery'
import '../styles/brand-auth.css'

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
  const [loading, setLoading] = useState(() => !session)
  const inboxRef = useRef(null)
  const emailRef = useRef(null)
  const returnToEmail = useRef(false)
  const [email, setEmail] = useState('')
  const [sentMagicLink, setSentMagicLink] = useState(false)
  // The form (and its focused button) is replaced by "Check your inbox":
  // move focus there so screen readers announce it.
  useEffect(() => {
    if (sentMagicLink) inboxRef.current?.focus()
    else if (returnToEmail.current) {
      returnToEmail.current = false
      emailRef.current?.focus()
    }
  }, [sentMagicLink])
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
      <div className="k-auth">
        <header className="k-auth-header">
          <div className="k-auth-header-inner">
            <Link to={localePath(locale, '/')} aria-label={t('site.nav.home')}>
              <BrandMark locale={locale} tagline={false} height={28} />
            </Link>
            <LanguageToggle />
          </div>
        </header>

        <main className="k-auth-main">
          <section className="k-auth-panel" aria-labelledby="auth-heading">
            <h1 id="auth-heading">{t('auth.heading')}</h1>
            <p className="k-auth-lead">{t('auth.lead')}</p>

            {errorMsg && (
              <div role="alert" className="k-auth-error">{errorMsg}</div>
            )}

            {sentMagicLink ? (
              <div className="k-auth-inbox">
                <span className="k-auth-inbox-mark"><IconCheck size={22} /></span>
                <h2 ref={inboxRef} tabIndex={-1}>{t('auth.checkInbox')}</h2>
                <p>{t('auth.sentLinkTo')} <bdi dir="ltr">{email}</bdi>.</p>
                <p className="k-auth-hint">{t('auth.inboxHint')}</p>
                <button type="button" className="k-auth-link" onClick={() => {
                  returnToEmail.current = true
                  setSentMagicLink(false)
                }}>
                  {t('auth.useDifferent')}
                </button>
              </div>
            ) : (
              <div className="k-auth-methods">
                <button type="button" onClick={() => handleOAuth('google')} className="k-auth-button k-auth-google">
                  {t('auth.continueGoogle')}
                </button>
                <p className="k-auth-divider">{t('auth.orMagicLink')}</p>
                <form onSubmit={handleEmailSubmit} className="k-auth-form">
                  <label htmlFor="auth-email">{t('auth.emailLabel')}</label>
                  <input
                    ref={emailRef}
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('auth.emailPlaceholder')}
                    dir="ltr"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="auth-email-hint"
                    className="kx-input"
                  />
                  <p id="auth-email-hint" className="k-auth-hint">{t('auth.emailHint')}</p>
                  <button type="submit" disabled={submitting} className="k-auth-button k-auth-submit">
                    {submitting ? t('auth.sendingLink') : t('auth.sendLink')}
                  </button>
                </form>
              </div>
            )}

            {backTo
              ? <a href={backTo} data-auth-back className="k-auth-link k-auth-back"><IconArrow size={18} />{t('auth.back')}</a>
              : <Link to={localePath(locale, '/')} data-auth-back className="k-auth-link k-auth-back"><IconArrow size={18} />{t('auth.home')}</Link>}
          </section>

          <aside className="k-auth-example" aria-label={t('auth.recipeExample')}>
            <Photo name="kitchen-pour" ratio="2 / 1" sizes="(min-width: 960px) 480px, 0px" className="k-auth-photo" />
            <WorkedExample />
          </aside>
        </main>
      </div>
    )
  }

  // App passes children as a render-prop function: <AuthGate>{(user) => ...}</AuthGate>.
  return typeof children === 'function' ? children(session.user) : children
}
