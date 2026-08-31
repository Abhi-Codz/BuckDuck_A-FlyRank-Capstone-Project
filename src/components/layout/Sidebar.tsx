import { NavLink } from 'react-router-dom'
import { ThemeToggle } from '../ui/ThemeToggle'

type SidebarEntry = {
  to: string
  label: string
  end?: boolean
  icon: React.ReactNode
}

const NAV: SidebarEntry[] = [
  {
    to: '/',
    label: 'Dashboard',
    end: true,
    icon: <IconHome />,
  },
  {
    to: '/transactions',
    label: 'Transactions',
    icon: <IconTransactions />,
  },
  {
    to: '/budgets',
    label: 'Budgets',
    icon: <IconBudgets />,
  },
  {
    to: '/savings',
    label: 'Savings',
    icon: <IconSavings />,
  },
  {
    to: '/insights',
    label: 'Insights',
    icon: <IconInsights />,
  },
]

export function Sidebar() {
  return (
    <aside className="bd-sidebar" aria-label="Primary navigation">
      {/* ---------------------------------------------------------- */}
      {/* Brand                                                       */}
      {/* ---------------------------------------------------------- */}

      <NavLink
        to="/"
        className="bd-sidebar-brand"
        aria-label="BuckDuck home"
      >
        <span className="bd-sidebar-brand-mark">
          B
        </span>

        <span className="bd-sidebar-brand-text">
          <span className="bd-sidebar-brand-name">
            BuckDuck
          </span>

          <span className="bd-sidebar-brand-sub">
            Personal finance
          </span>
        </span>
      </NavLink>

      {/* ---------------------------------------------------------- */}
      {/* Main navigation                                             */}
      {/* ---------------------------------------------------------- */}

      <div className="bd-sidebar-section">
        <div className="bd-sidebar-section-label">
          Finance
        </div>

        <nav className="bd-sidebar-nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="bd-sidebar-link"
            >
              {item.icon}

              <span>
                {item.label}
              </span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* ---------------------------------------------------------- */}
      {/* Bottom navigation                                           */}
      {/* ---------------------------------------------------------- */}

      <div className="bd-sidebar-bottom">
        <div className="bd-sidebar-section">
          <div className="bd-sidebar-section-label">
            Preferences
          </div>

          <NavLink
            to="/settings"
            className="bd-sidebar-link"
          >
            <IconSettings />
            <span>Settings</span>
          </NavLink>

          <ThemeToggle surface="sidebar" />
        </div>

        <div className="bd-sidebar-footer">
          <div className="bd-sidebar-footer-line">
            <span className="bd-sidebar-footer-dot" />
            <span>BuckDuck</span>
          </div>

          <span className="bd-sidebar-footer-version">
            Personal Finance: a Mishra, Abhinav production
          </span>
        </div>
      </div>
    </aside>
  )
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function IconHome() {
  return (
    <svg
      className="bd-sidebar-link-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5 10.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9.5" />
    </svg>
  )
}

function IconTransactions() {
  return (
    <svg
      className="bd-sidebar-link-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 7h13" />
      <path d="m14 4 3 3-3 3" />
      <path d="M20 17H7" />
      <path d="m10 20-3-3 3-3" />
    </svg>
  )
}

function IconBudgets() {
  return (
    <svg
      className="bd-sidebar-link-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3a9 9 0 1 0 9 9h-9z" />
      <path
        d="M12 3a9 9 0 0 1 9 9h-9z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  )
}

function IconSavings() {
  return (
    <svg
      className="bd-sidebar-link-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle
        cx="12"
        cy="12"
        r="1.5"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  )
}

function IconInsights() {
  return (
    <svg
      className="bd-sidebar-link-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3v0h6v0c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg
      className="bd-sidebar-link-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="3" />

      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  )
}
