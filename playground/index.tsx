import { useState } from 'react'
import { Disclosure } from './Disclosure'
import { Modal } from './Modal'
import { Tabs } from './Tabs'

export function Playground() {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <main className="playground">
      <h1>Assignment 4 playground</h1>
      <p>
        Isolated keyboard demo for Modal, Tabs, and Disclosure. The BuckDuck app is unchanged — open{' '}
        <code>/playground/index.html</code> while the Vite dev server is running.
      </p>

      <section>
        <h2>Disclosure</h2>
        <p>Enter or Space on the button toggles the region. Tab order stays button → content → next control.</p>
        <Disclosure title="Show spending tip">
          <p>
            Track small UPI payments for a week. Patterns are easier to see when every snack and ride is in one
            list.
          </p>
          <button type="button" className="playground-button">
            Focusable control inside disclosure
          </button>
        </Disclosure>
      </section>

      <section>
        <h2>Tabs (automatic activation)</h2>
        <p>
          Left/Right arrows move and activate. Home and End jump to the ends. Tab leaves the active tab and lands on
          the panel (or the next page control).
        </p>
        <Tabs
          aria-label="Playground sample tabs"
          tabs={[
            {
              id: 'overview',
              label: 'Overview',
              content: (
                <p>
                  Overview panel. This text is in the tab panel so Tab from the active tab should move here, not to
                  the next tab.
                </p>
              ),
            },
            {
              id: 'details',
              label: 'Details',
              content: (
                <>
                  <p>Details panel with a nested control.</p>
                  <button type="button" className="playground-button">
                    Nested button
                  </button>
                </>
              ),
            },
            {
              id: 'notes',
              label: 'Notes',
              content: <p>Notes panel. Arrow keys wrap from the last tab back to the first.</p>,
            },
          ]}
        />
      </section>

      <section>
        <h2>Modal</h2>
        <p>Escape, backdrop click, or Close dismisses the dialog. Focus returns to this Open button.</p>
        <button type="button" className="playground-button" onClick={() => setModalOpen(true)}>
          Open sample modal
        </button>
        <button type="button" className="playground-button playground-button-secondary">
          Control after modal trigger
        </button>
        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Confirm sample action">
          <p>Focus should stay inside this dialog. Shift+Tab wraps from the first control to Close.</p>
          <label className="playground-field">
            Sample input
            <input type="text" name="playground-sample" />
          </label>
        </Modal>
      </section>
    </main>
  )
}
