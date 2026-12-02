---
'@open-wc/components': patch
---

Localize the `owc-doughnut-chart` empty and unavailable messages through the package's
translations: they now default to English ("No data", "Not available") and switch to German with
`lang="de"` once `@open-wc/components/register/de.js` is loaded. `emptyLabel` and
`unavailableLabel` now default to an empty string and, when set, still override the localized
messages. To keep the previous German text without registering German, set `empty-label="Keine
Daten"` and `unavailable-label="Nicht verfügbar"`.
