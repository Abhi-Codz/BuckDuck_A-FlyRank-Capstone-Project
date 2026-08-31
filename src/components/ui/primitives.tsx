import type { CSSProperties, ReactNode } from 'react'

export function Card({
  children,
  as: As = 'section',
  className,
  style,
  padding = 'md',
  ariaLabel,
}: {
  children: ReactNode
  as?: 'section' | 'article' | 'div'
  className?: string
  style?: CSSProperties
  padding?: 'none' | 'sm' | 'md' | 'lg'
  ariaLabel?: string
}) {
  const pad =
    padding === 'none' ? '0' : padding === 'sm' ? 'var(--space-3)' : padding === 'lg' ? 'var(--space-6)' : 'var(--space-5)'
  return (
    <As
      aria-label={ariaLabel}
      className={className}
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        padding: pad,
        ...style,
      }}
    >
      {children}
    </As>
  )
}

export function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  ariaLabel,
  fullWidth = false,
  type_attr,
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  ariaLabel?: string
  fullWidth?: boolean
  type_attr?: 'button' | 'submit' | 'reset'
}) {
  const styles: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--space-2)',
    fontFamily: 'inherit',
    fontWeight: 600,
    fontSize: size === 'sm' ? 'var(--text-sm)' : size === 'lg' ? 'var(--text-lg)' : 'var(--text-base)',
    padding:
      size === 'sm'
        ? 'var(--space-2) var(--space-3)'
        : size === 'lg'
        ? 'var(--space-3) var(--space-5)'
        : 'var(--space-2) var(--space-4)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid transparent',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all var(--duration-fast) var(--ease)',
    opacity: disabled ? 0.5 : 1,
    width: fullWidth ? '100%' : 'auto',
  }
  if (variant === 'primary') {
    styles.background = 'var(--color-brand)'
    styles.color = 'var(--color-text-on-brand)'
    styles.borderColor = 'var(--color-brand)'
  } else if (variant === 'secondary') {
    styles.background = 'var(--color-surface)'
    styles.color = 'var(--color-text)'
    styles.borderColor = 'var(--color-border-strong)'
  } else if (variant === 'ghost') {
    styles.background = 'transparent'
    styles.color = 'var(--color-text)'
  } else {
    styles.background = 'var(--color-danger-soft)'
    styles.color = 'var(--color-danger)'
    styles.borderColor = 'var(--color-danger-soft)'
  }
  return (
    <button
      type={type_attr ?? type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      style={styles}
    >
      {children}
    </button>
  )
}

export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand'
}) {
  const palette: Record<string, { bg: string; fg: string }> = {
    neutral: { bg: 'var(--color-surface-2)', fg: 'var(--color-text)' },
    success: { bg: 'var(--color-success-soft)', fg: 'var(--color-success)' },
    warning: { bg: 'var(--color-warning-soft)', fg: 'var(--color-warning)' },
    danger: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger)' },
    info: { bg: 'var(--color-info-soft)', fg: 'var(--color-info)' },
    brand: { bg: 'var(--color-brand-soft)', fg: 'var(--color-brand)' },
  }
  const entry = palette[tone] ?? palette['neutral']
  const { bg, fg } = entry ?? { bg: 'var(--color-surface-2)', fg: 'var(--color-text)' }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: bg,
        color: fg,
        padding: '2px 8px',
        borderRadius: 'var(--radius-pill)',
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}

export function ProgressBar({
  value,
  max = 1,
  state = 'safe',
  label,
}: {
  value: number
  max?: number
  state?: 'safe' | 'warning' | 'danger' | 'over'
  label?: string
}) {
  const pct = Math.max(0, Math.min(1.2, max > 0 ? value / max : 0))
  const colorMap = {
    safe: 'var(--color-success)',
    warning: 'var(--color-warning)',
    danger: 'var(--color-danger)',
    over: 'var(--color-danger)',
  }
  const bgMap = {
    safe: 'var(--color-success-soft)',
    warning: 'var(--color-warning-soft)',
    danger: 'var(--color-danger-soft)',
    over: 'var(--color-danger-soft)',
  }
  return (
    <div>
      {label && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 'var(--text-xs)',
            color: 'var(--color-text-muted)',
            marginBottom: 'var(--space-1)',
          }}
        >
          <span>{label}</span>
          <span aria-hidden="true">{Math.round(pct * 100)}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(pct * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
        style={{
          width: '100%',
          height: '8px',
          background: bgMap[state],
          borderRadius: 'var(--radius-pill)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${Math.min(100, pct * 100)}%`,
            height: '100%',
            background: colorMap[state],
            transition: 'width var(--duration-base) var(--ease)',
          }}
        />
      </div>
    </div>
  )
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <Card padding="lg">
      <div
        style={{
          textAlign: 'center',
          padding: 'var(--space-6) 0',
          color: 'var(--color-text-muted)',
        }}
      >
        <div style={{ fontSize: 'var(--text-xl)', fontWeight: 700, marginBottom: 'var(--space-2)', color: 'var(--color-text)' }}>
          {title}
        </div>
        <div style={{ marginBottom: action ? 'var(--space-4)' : 0 }}>{body}</div>
        {action}
      </div>
    </Card>
  )
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      style={{
        background: 'var(--color-danger-soft)',
        color: 'var(--color-danger)',
        padding: 'var(--space-3) var(--space-4)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-danger)',
        fontSize: 'var(--text-sm)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-2)',
      }}
    >
      <span aria-hidden="true">⚠</span>
      <span>{message}</span>
    </div>
  )
}

/**
 * Non-alarming notice. Use for configuration notes, fallback
 * explanations, or any "things are working but here's the
 * context" message. Resets `role` from `alert` to `status`
 * so screen readers don't announce it as an error.
 */
export function NoteBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      style={{
        background: 'var(--color-surface-2)',
        color: 'var(--color-text-muted)',
        padding: 'var(--space-3) var(--space-4)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        fontSize: 'var(--text-sm)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-2)',
      }}
    >
      <span aria-hidden="true">ℹ</span>
      <span>{message}</span>
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        color: 'var(--color-text-muted)',
        fontSize: 'var(--text-sm)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '14px',
          height: '14px',
          border: '2px solid var(--color-border)',
          borderTopColor: 'var(--color-brand)',
          borderRadius: '50%',
          animation: 'bd-spin 0.8s linear infinite',
        }}
      />
      <span>{label}</span>
      <style>{`@keyframes bd-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
