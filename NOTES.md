\# Assignment 4 — Accessible Component Notes



\## Overview



For this assignment, I first implemented three interactive components manually in React + TypeScript without using a component library:



\* Modal dialog

\* Tabs

\* Disclosure



The components were implemented in the `playground/` directory and reviewed against the WAI-ARIA Authoring Practices patterns. The implementation focuses on keyboard accessibility, correct ARIA attributes, focus behavior, and TypeScript typing.



\## Manual Implementation Review



\### 1. Modal Dialog



The manually implemented modal includes:



\* `role="dialog"`

\* `aria-modal="true"`

\* `aria-labelledby`

\* Initial focus moved into the dialog

\* Focus trapping with `Tab` and `Shift+Tab`

\* `Escape` to close

\* Restoration of focus to the element that opened the dialog

\* A fallback to focus the dialog itself when there are no focusable elements



A significant part of the implementation had to be handled manually because focus management is not provided by basic React state alone.



\### 2. Tabs



The manually implemented tabs include:



\* `role="tablist"`

\* `role="tab"`

\* `role="tabpanel"`

\* `aria-selected`

\* `aria-controls`

\* `aria-labelledby`

\* Roving `tabIndex`

\* Arrow Right / Arrow Left navigation

\* `Home` and `End` navigation

\* Automatic activation of the focused tab



The keyboard behavior required explicit event handling and focus management.



\### 3. Disclosure



The disclosure uses a native button and implements:



\* `aria-expanded`

\* `aria-controls`

\* Keyboard interaction through the native button behavior

\* Content visibility controlled by the disclosure state



Using a native `<button>` means Enter and Space keyboard behavior is provided by the browser rather than requiring custom keyboard handlers.



\## Comparison With shadcn/ui



shadcn/ui's accessible components provide a more complete and production-oriented implementation than the minimal playground versions.



\### Gap 1 — Modal Focus Management



The manually implemented modal contains a basic focus-trapping implementation based on querying focusable elements inside the dialog.



A production component such as shadcn/ui's Dialog relies on Radix UI primitives for more comprehensive focus management. This includes handling focus guards, focus scopes, restoration, and more complex focus scenarios that are easy to miss when implementing a dialog manually.



\*\*Lesson:\*\* Focus management is considerably more complex than simply moving focus into a modal and cycling through a list of focusable elements.



\### Gap 2 — Tabs State and Keyboard Infrastructure



The manual Tabs implementation explicitly handles Arrow Left, Arrow Right, Home, and End and maintains a roving `tabIndex`.



shadcn/ui's Tabs component delegates much of this accessibility behavior to Radix UI's Tabs primitive, which provides a more thoroughly tested implementation for keyboard navigation, focus management, selection state, and associated ARIA relationships.



\*\*Lesson:\*\* A small amount of keyboard code can implement the basic pattern, but a reusable production component needs to account for more interaction and edge cases.



\### Gap 3 — Production-Level Edge Cases



The playground components intentionally remain small so that their behavior can be understood and reviewed.



A library implementation generally handles additional edge cases and integration concerns, such as complex focus scenarios, nested interactive components, component composition, disabled states, and lifecycle behavior.



\*\*Lesson:\*\* Accessibility is not only about adding ARIA attributes. Correct interaction behavior and focus management are equally important.



\## What I Learned



The biggest lesson from implementing these components manually was that accessibility behavior cannot be treated as an afterthought.



React makes it straightforward to render the UI, but keyboard interaction, focus management, and ARIA relationships require deliberate implementation.



Building the components manually also made it easier to understand what accessibility-focused component libraries are solving. The value of a library such as shadcn/ui is not simply its styling or markup; its underlying primitives provide carefully implemented interaction and accessibility behavior that would otherwise have to be developed and tested manually.



\## Verification



The project was checked with the TypeScript/Vite production build:



```text

npm run build

```



The build completed successfully with no TypeScript compilation errors.



The playground components were also intended to be tested using keyboard-only interaction:



\* Modal: Tab, Shift+Tab, Escape

\* Tabs: Tab, Arrow Left, Arrow Right, Home, End

\* Disclosure: Tab, Enter, Space



