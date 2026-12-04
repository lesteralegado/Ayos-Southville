# 02: Make navigation, language, and core pages reliable

**What to build:** Visitors, residents, and operators can reach their primary tasks using a compact, role-aware header. Core pages stay usable across language changes, failed browser storage, keyboard navigation, and small viewports.

**Blocked by:** None (can start immediately)

**Status:** resolved

[Parent QA spec](../spec.md) · QA-02, QA-18, QA-19, QA-25, QA-27

## Acceptance criteria

- [x] Failing or blocked language preference reads and writes leave routes and forms usable. The language switch updates the current session even when the preference cannot be saved. Verify both failure cases in the browser.
- [x] When storage is available, the preference persists and initializes as early as the existing app permits. English and Filipino use consistent terms for repeated actions, statuses, and the test scenario banner.
- [x] The compact header shows actions appropriate to signed-out visitors, residents, and operators. Its skip link appears on focus and moves keyboard focus to the main content. Keyboard order and primary touch targets remain usable on small phones.
- [x] Core pages have distinct browser titles and task-first headings. Sign-in retains its compact layout at ordinary sizes, and fields and actions remain reachable with enlarged text or an open software keyboard.
- [x] Shared controls reuse existing semantic colors, visible focus, and disclosure patterns while retaining the paper-and-green visual identity. Verify representative English and Filipino phone and desktop layouts, including a 320px case, and record which keyboard checks used physical devices.

## Answer

The shared header now collapses role-appropriate destinations into a keyboard-accessible menu on small screens. The first Tab reveals the skip link, Enter focuses the main content, and Escape returns focus to the menu button. Sign-in and registration identify the form task in the primary heading. The shell renders localized page titles and the test scenario banner, and uses the saved language for server rendering when its preference cookie is available.

Chromium checks on the assembled app with isolated Firebase accounts covered signed-out visitors, residents, and operators. At 320px wide the collapsed Filipino header measured 49px on sign-in and 53px on the resident and operator pages. All menu links fit the viewport with at least 44px of height. Sign-in and registration stayed usable when preference reads and writes failed separately. With both storage methods blocked, a resident signed in and returned to the original privacy task in Filipino.

English and Filipino sign-in fit at 1440×900 and 390×844 without scrolling. At 320×568 and with a 320×300 viewport and 200% text, the inner form scrolled to its last action without horizontal overflow. Chromium also exercised 2× pinch zoom, keyboard focus, legacy preference migration, and server-rendered Filipino titles before hydration. The reduced viewport simulated the space available above a software keyboard. All keyboard checks used browser automation. Physical phone keyboards and assistive technology remain unverified.
