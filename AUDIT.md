\# BuckDuck Accessibility \& Performance Audit



\## Audit Overview



\*\*Project:\*\* BuckDuck

\*\*Branch:\*\* `assignment-7-a11y-performance`

\*\*Audit date:\*\* September 1, 2026

\*\*Deployment audited:\*\* BuckDuck Vercel preview



This audit covers Lighthouse mobile/desktop results, WAVE accessibility evaluation, keyboard-only testing, and the AI chat interaction.



\---



\## 1. Lighthouse Baseline



\### Mobile



| Category       |  Score |

| -------------- | -----: |

| Performance    | \*\*88\*\* |

| Accessibility  | \*\*95\*\* |

| Best Practices | \*\*96\*\* |

| SEO            | \*\*91\*\* |



Mobile Lighthouse was run using the emulated Moto G Power profile with Slow 4G throttling.



\### Core Web Vitals / Performance Metrics



| Metric                         |     Result |

| ------------------------------ | ---------: |

| First Contentful Paint (FCP)   |  \*\*2.0 s\*\* |

| Largest Contentful Paint (LCP) |  \*\*2.0 s\*\* |

| Total Blocking Time (TBT)      |   \*\*0 ms\*\* |

| Cumulative Layout Shift (CLS)  |      \*\*0\*\* |

| Speed Index                    | \*\*16.4 s\*\* |



The application meets the assignment's absolute mobile Performance requirement of 80 and exceeds the minimum Accessibility requirement of 90.



\### Desktop



| Category       |   Score |

| -------------- | ------: |

| Performance    |  \*\*99\*\* |

| Accessibility  |  \*\*95\*\* |

| Best Practices | \*\*100\*\* |

| SEO            |  \*\*91\*\* |



\---



\## 2. WAVE Accessibility Audit



WAVE was run against the deployed application.



| WAVE Result     |        Count |

| --------------- | -----------: |

| Errors          |        \*\*0\*\* |

| Contrast Errors |        \*\*0\*\* |

| Alerts          |        \*\*4\*\* |

| Features        |        \*\*3\*\* |

| Structure       |        \*\*5\*\* |

| ARIA            |       \*\*32\*\* |

| AIM Score       | \*\*9.9 / 10\*\* |



\### WAVE Findings



WAVE reported four informational/manual-review alerts:



\* 2 redundant link alerts

\* 1 very small text alert

\* 1 redundant title text alert



No WAVE errors or contrast errors were reported.



These alerts were treated as manual-review findings rather than confirmed accessibility failures. The page was therefore not subjected to unnecessary structural changes solely to eliminate informational WAVE warnings.



\---



\## 3. Keyboard Accessibility



A keyboard-only pass was performed through the primary application flow.



\### Navigation



\* Sidebar navigation is reachable with `Tab`.

\* Reverse navigation works with `Shift + Tab`.

\* Navigation links activate correctly with `Enter`.

\* Mouse interaction is not required for navigation.



\### Transactions



The Transactions flow was tested using keyboard navigation.



\* Transaction controls are reachable with `Tab`.

\* Form controls can be reached and operated with the keyboard.

\* The transaction flow functions without mouse interaction.



\### Chat



The AI chat flow was also tested using keyboard-only interaction.



\* Chat input is keyboard reachable.

\* Messages can be entered and submitted using the keyboard.

\* The AI generation controls are keyboard accessible.

\* The Stop control is reachable during generation.

\* The chat interaction can be completed without mouse input.



\---



\## 4. AI-Specific Accessibility



The AI chat was specifically tested as required by the assignment.



The streamed response interaction was verified together with the keyboard-accessible Stop control.



The Stop control is reachable through normal keyboard focus navigation and can be activated without mouse interaction.



\---



\## 5. Performance Findings



The mobile Performance score was \*\*88\*\*, which exceeds the rubric's absolute minimum of 80.



The most notable Lighthouse diagnostics were:



\* Render-blocking requests

\* Google Fonts stylesheet request

\* Unused JavaScript



However, the measured core performance metrics were strong:



\* FCP: \*\*2.0 s\*\*

\* LCP: \*\*2.0 s\*\*

\* TBT: \*\*0 ms\*\*

\* CLS: \*\*0\*\*



No performance refactor was introduced solely to optimize diagnostic estimates that did not correspond to a degraded core metric.



\---



\## 6. Changes



No broad accessibility or performance refactor was required after the audit.



The audit confirmed that:



\* Lighthouse Accessibility is already above 90.

\* WAVE reports \*\*0 errors\*\* and \*\*0 contrast errors\*\*.

\* The primary application flow is keyboard accessible.

\* The AI chat can be operated using the keyboard.

\* The Stop control is keyboard reachable.

\* Core Web Vitals are strong, particularly TBT and CLS.



The existing implementation was therefore preserved rather than introducing unnecessary changes that could affect the application's functionality or visual design.



\---



## 7. Audit Result

No code changes were made following the audit because the application already met the key accessibility requirements:

| Requirement                      |       Result |
| -------------------------------- | -----------: |
| Mobile Performance               |       **88** |
| Mobile Accessibility             |       **95** |
| WAVE Errors                      |        **0** |
| WAVE Contrast Errors             |        **0** |
| WAVE AIM Score                   | **9.9 / 10** |
| Keyboard-only primary flow       |     **Pass** |
| Keyboard-accessible chat         |     **Pass** |
| Keyboard-accessible Stop control |     **Pass** |

These results represent the completed audit baseline. No separate post-change Lighthouse run was performed because no remediation changes were introduced.




\## 8. Conclusion



BuckDuck currently satisfies the key accessibility requirements identified in the assignment:



\* Mobile Lighthouse Accessibility: \*\*95\*\*

\* Mobile Lighthouse Performance: \*\*88\*\*

\* WAVE Errors: \*\*0\*\*

\* WAVE Contrast Errors: \*\*0\*\*

\* AIM Score: \*\*9.9 / 10\*\*

\* Primary flow: \*\*keyboard accessible\*\*

\* Chat: \*\*keyboard accessible\*\*

\* Stop control: \*\*keyboard reachable\*\*



The application was intentionally left unchanged where the audit identified only non-critical informational findings. This avoids introducing unnecessary regressions while maintaining the existing strong accessibility and performance baseline.



