import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Overview from './tabs/Overview.jsx'
import Algorithm from './tabs/Algorithm.jsx'
import Benchmarks from './tabs/Benchmarks.jsx'
import Simulate from './tabs/Simulate.jsx'
import ML from './tabs/ML.jsx'
import { DOI_URL, REPO_URL } from './data.js'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'algorithm', label: 'Algorithm' },
  { id: 'simulate', label: 'Simulation' },
  { id: 'benchmarks', label: 'Benchmarks' },
  { id: 'ml', label: 'Machine Learning' },
]

function initialTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function initialTab() {
  const hash = window.location.hash.replace('#', '')
  return TABS.some((t) => t.id === hash) ? hash : 'overview'
}

export default function App() {
  const [tab, setTab] = useState(initialTab)
  const [theme, setTheme] = useState(initialTheme)
  const tabsRef = useRef(null)
  const [indicator, setIndicator] = useState(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Slide a single underline bar to the active tab button instead of
  // toggling a static border per-button.
  useLayoutEffect(() => {
    const measure = () => {
      const active = tabsRef.current?.querySelector('[aria-selected="true"]')
      if (!active) return
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [tab])

  // Fade + rise each card into view once as it crosses the viewport.
  // Tab content fully remounts on switch, so this re-scans on every `tab`
  // change; reduced-motion users get everything shown immediately.
  useEffect(() => {
    const targets = document.querySelectorAll('main .card, main .hero')
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    targets.forEach((el, i) => {
      el.classList.add('reveal')
      el.style.transitionDelay = `${Math.min(i, 6) * 40}ms`
    })

    if (reduceMotion) {
      targets.forEach((el) => el.classList.add('in-view'))
      return undefined
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    targets.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [tab])

  const goTo = (id) => {
    setTab(id)
    window.history.replaceState(null, '', `#${id}`)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="shell">
      <header className="site-header">
        <div className="brand">
          <span className="brand-title">Khalil Mouhah</span>
          <span className="brand-sub">
            Parallel algorithms · published research · applied ML
          </span>
        </div>
        <div className="header-actions">
          <a
            className="header-link"
            href={DOI_URL}
            target="_blank"
            rel="noreferrer"
          >
            Paper (DOI)
          </a>
          <a
            className="header-link"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
        </div>
      </header>

      <nav className="tabs" role="tablist" aria-label="Sections" ref={tabsRef}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="tab"
            aria-selected={tab === t.id}
            onClick={() => goTo(t.id)}
          >
            {t.label}
          </button>
        ))}
        {indicator && (
          <span
            className="tab-indicator"
            style={{ left: indicator.left, width: indicator.width }}
            aria-hidden="true"
          />
        )}
      </nav>

      <main>
        {tab === 'overview' && <Overview goTo={goTo} />}
        {tab === 'algorithm' && <Algorithm />}
        {tab === 'simulate' && <Simulate />}
        {tab === 'benchmarks' && <Benchmarks />}
        {tab === 'ml' && <ML />}
      </main>

      <footer className="footer">
        <span>
          © {new Date().getFullYear()} Khalil Mouhah · MIT License
        </span>
        <span>
          Built with React + Vite ·{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            Source
          </a>
        </span>
      </footer>
    </div>
  )
}
