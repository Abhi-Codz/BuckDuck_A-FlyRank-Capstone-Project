import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { ThemeToggle } from '../ui/ThemeToggle'

/* ------------------------------------------------------------------ */
/* Magnification hook — measures the cursor's distance to each item   */
/* and writes a per-item --dock-scale CSS custom property.            */
/* ------------------------------------------------------------------ */
function useDockMagnification(
  ref: React.RefObject<HTMLElement | null>,
  options: { maxScale?: number; radius?: number; baseScale?: number } = {},
) {
  const { maxScale = 1.65, radius = 110, baseScale = 1 } = options
  useEffect(() => {
    const dock = ref.current
    if (!dock) return
    const items = Array.from(dock.querySelectorAll<HTMLElement>('[data-dock-item]'))
    if (items.length === 0) return

    let rafId = 0
    const setScales = (mouseX: number | null) => {
      for (const item of items) {
        if (mouseX === null) {
          item.style.setProperty('--dock-scale', String(baseScale))
          continue
        }
        const rect = item.getBoundingClientRect()
        const center = rect.left + rect.width / 2
        const distance = Math.abs(mouseX - center)
        // Cosine falloff: 1 at distance=0, smooth to 0 past radius.
        const t = Math.max(0, 1 - distance / radius)
        const scale = baseScale + (maxScale - baseScale) * Math.pow(t, 1.6)
        item.style.setProperty('--dock-scale', String(scale.toFixed(3)))
      }
    }

    const onMove = (e: MouseEvent) => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = 0
        setScales(e.clientX)
      })
    }
    const onLeave = () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      setScales(null)
    }

    dock.addEventListener('mousemove', onMove)
    dock.addEventListener('mouseleave', onLeave)
    return () => {
      dock.removeEventListener('mousemove', onMove)
      dock.removeEventListener('mouseleave', onLeave)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [ref, maxScale, radius, baseScale])
}

/* ------------------------------------------------------------------ */
/* Dock navigation                                                     */
/* ------------------------------------------------------------------ */
type DockEntry = { to: string; label: string; end?: boolean; icon: React.ReactNode }

const NAV: DockEntry[] = [
  { to: '/', label: 'Dashboard', end: true, icon: <IconHome /> },
  { to: '/transactions', label: 'Transactions', icon: <IconTransactions /> },
  { to: '/budgets', label: 'Budgets', icon: <IconBudgets /> },
  { to: '/savings', label: 'Savings', icon: <IconSavings /> },
  { to: '/insights', label: 'Insights', icon: <IconInsights /> },
  { to: '/settings', label: 'Settings', icon: <IconSettings /> },
]

export function Dock() {
  const dockRef = useRef<HTMLElement | null>(null)
  useDockMagnification(dockRef)

  return (
    <nav
      ref={dockRef}
      className="bd-dock"
      aria-label="Primary"
    >
      <NavLink
        to="/"
        end
        data-dock-item
        aria-label="BuckDuck — home"
        className="bd-dock-item bd-dock-brand"
        style={{ color: 'var(--color-text)' }}
      >
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, lineHeight: 1 }}>B</span>
        <span className="bd-dock-item-tooltip">BuckDuck</span>
      </NavLink>

      <span className="bd-dock-divider" aria-hidden="true" />

      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          data-dock-item
          className="bd-dock-item"
          aria-label={item.label}
        >
          {item.icon}
          <span className="bd-dock-item-tooltip">{item.label}</span>
        </NavLink>
      ))}

      <span className="bd-dock-divider" aria-hidden="true" />

      <div data-dock-item>
        <ThemeToggle />
      </div>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Icon set — minimal, single-stroke, currentColor.                   */
/* ------------------------------------------------------------------ */
function IconHome() {
  return (
    <svg className="bd-dock-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5 10.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9.5" />
    </svg>
  )
}

function IconTransactions() {
  return (
    <svg className="bd-dock-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 7h13" />
      <path d="m14 4 3 3-3 3" />
      <path d="M20 17H7" />
      <path d="m10 20-3-3 3-3" />
    </svg>
  )
}

function IconBudgets() {
  return (
    <svg className="bd-dock-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 3a9 9 0 1 0 9 9h-9z" />
      <path d="M12 3a9 9 0 0 1 9 9h-9z" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconSavings() {
  return (
    <svg className="bd-dock-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconInsights() {
  return (
    <svg className="bd-dock-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3v0h6v0c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg className="bd-dock-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  )
}
