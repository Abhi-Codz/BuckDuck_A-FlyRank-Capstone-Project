import { useLocation, Outlet } from 'react-router-dom'
import { useAppData } from '../../hooks/useAppData'
import { Dock } from './Dock'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const location = useLocation()
  const { hasAnyData, data } = useAppData()

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop navigation */}
      <Sidebar />

      {/* Mobile navigation */}
      <Dock />

      {/* Application content */}
      <div className="bd-app-content">
        <main
          id="main"
          key={location.pathname}
          className="bd-page"
        >
          {data.isDemoData && hasAnyData && (
            <div
              role="status"
              className="bd-demo-banner"
            >
              <span aria-hidden="true">
                ●
              </span>

              <span>
                You&apos;re concurrently viewing a demo data. Rather replace it from Settings any time.
              </span>
            </div>
          )}

          <Outlet />
        </main>
      </div>
    </>
  )
}