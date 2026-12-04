# 03: Make public reports easier to find and browse

**What to build:** Mobile visitors can find Browse reports quickly. Everyone can understand and navigate public results, recover from invalid filters, and interpret the map alongside the accessible list.

**Blocked by:** None (can start immediately)

**Status:** resolved

[Parent QA spec](../spec.md) · QA-04, QA-17, QA-22

## Acceptance criteria

- [x] On a small phone, Browse reports and Report a concern appear near the top as easy-to-tap actions. The pilot scope and independence disclosure remain available in English and Filipino.
- [x] Public filters have visible labels and programmatic names. The report results use valid semantics, and changes to the result count are announced. Verify empty, populated, and filtered states with keyboard, browser, and axe checks.
- [x] Map mode preserves the accessible report list and explains that the map covers the current page of results. The distance control identifies its reference point, and list and map agree on the results in scope.
- [x] An unsupported filter in a shared URL displays a localized inline explanation and a clear action next to it. Using that action restores valid results and preserves compatible filters.

## Answer

Both homepage actions fit near the top at 320px and provide at least 44px of tap height. The English and Filipino scope and disclosure remain available. Public results use a named list and a live count. The distance label identifies the Southville 1 reference point, and map mode explains the current-page scope.

Chromium verified keyboard activation, pagination, marker-to-list agreement, and recovery from a shared URL containing an invalid date and view alongside a valid Assigned status. Axe reported no violations in the populated map/list, Filipino filtered results, and empty results at desktop, tablet, and mobile widths using synthetic discovery fixtures.
