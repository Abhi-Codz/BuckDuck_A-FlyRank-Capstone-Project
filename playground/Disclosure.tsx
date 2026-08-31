import { useId, useState, type ReactNode } from 'react'

export type DisclosureProps = {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}

export function Disclosure({ title, children, defaultOpen = false }: DisclosureProps) {
  const contentId = useId()
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="playground-disclosure">
      <button
        type="button"
        className="playground-disclosure-trigger"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
      >
        <span aria-hidden="true" className="playground-disclosure-icon">
          {open ? '▾' : '▸'}
        </span>
        {title}
      </button>
      <div id={contentId} hidden={!open} className="playground-disclosure-content">
        {children}
      </div>
    </div>
  )
}
