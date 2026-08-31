import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export type TabItem = {
  id: string
  label: string
  content: ReactNode
}

export type TabsProps = {
  tabs: TabItem[]
  defaultIndex?: number
  'aria-label'?: string
}

export function Tabs({ tabs, defaultIndex = 0, 'aria-label': ariaLabel }: TabsProps) {
  const idPrefix = useId()
  const [activeIndex, setActiveIndex] = useState(() => {
    if (tabs.length === 0) {
      return 0
    }
    return Math.min(Math.max(defaultIndex, 0), tabs.length - 1)
  })
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const activateTab = (index: number) => {
    if (tabs.length === 0) {
      return
    }
    const nextIndex = (index + tabs.length) % tabs.length
    setActiveIndex(nextIndex)
    // Automatic activation: moving to a tab also shows its panel and keeps focus on the tab.
    tabRefs.current[nextIndex]?.focus()
  }

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        activateTab(index + 1)
        break
      case 'ArrowLeft':
        event.preventDefault()
        activateTab(index - 1)
        break
      case 'Home':
        event.preventDefault()
        activateTab(0)
        break
      case 'End':
        event.preventDefault()
        activateTab(tabs.length - 1)
        break
      default:
        break
    }
  }

  if (tabs.length === 0) {
    return null
  }

  return (
    <div className="playground-tabs">
      <div role="tablist" aria-label={ariaLabel} className="playground-tablist">
        {tabs.map((tab, index) => {
          const selected = index === activeIndex
          const tabId = `${idPrefix}-tab-${tab.id}`
          const panelId = `${idPrefix}-panel-${tab.id}`
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              className={selected ? 'playground-tab is-active' : 'playground-tab'}
              onClick={() => activateTab(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {tabs.map((tab, index) => {
        const selected = index === activeIndex
        const tabId = `${idPrefix}-tab-${tab.id}`
        const panelId = `${idPrefix}-panel-${tab.id}`
        return (
          <div
            key={tab.id}
            id={panelId}
            role="tabpanel"
            aria-labelledby={tabId}
            hidden={!selected}
            tabIndex={selected ? 0 : undefined}
            className="playground-tabpanel"
          >
            {tab.content}
          </div>
        )
      })}
    </div>
  )
}
