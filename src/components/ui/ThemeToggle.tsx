import {
  useTheme,
  type ResolvedTheme,
  type ThemeMode,
} from '../../hooks/useTheme'

type ThemeToggleProps = {
  /** Which surface the toggle is rendered on. Drives the icon size + label. */
  surface?: 'sidebar' | 'dock'
}

export function ThemeToggle({ surface = 'dock' }: ThemeToggleProps) {
  const { mode, resolved, setMode } = useTheme()
  const label = nextLabel(mode)
  const isSidebar = surface === 'sidebar'

  return (
    <button
      type="button"
      onClick={() => setMode(next(mode))}
      className={isSidebar ? 'bd-sidebar-link bd-sidebar-theme-toggle' : 'bd-dock-item'}
      aria-label={`Theme: ${mode}. Click to switch to ${label}.`}
      title={`Theme: ${mode}`}
      data-testid="theme-toggle"
    >
      <ThemeIcon resolved={resolved} surface={surface} />

      {isSidebar ? (
        <span className="bd-sidebar-theme-label">
          Theme: {mode}
        </span>
      ) : (
        <span className="bd-dock-item-tooltip">
          {label}
        </span>
      )}
    </button>
  )
}

function next(mode: ThemeMode): ThemeMode {
  if (mode === 'auto') return 'light'
  if (mode === 'light') return 'dark'
  return 'auto'
}

function nextLabel(mode: ThemeMode): string {
  if (mode === 'auto') return 'light'
  if (mode === 'light') return 'dark'
  return 'auto'
}

function ThemeIcon({
  resolved,
  surface,
}: {
  resolved: ResolvedTheme
  surface: 'sidebar' | 'dock'
}) {
  const iconClass =
    surface === 'sidebar' ? 'bd-sidebar-link-icon' : 'bd-dock-item-icon'

  if (resolved === 'dark') {
    return (
      <svg
        className={iconClass}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
    )
  }

  return (
    <svg
      className={iconClass}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="4" />

      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}
