# STATUS – STA-239 (PostHog-Opt-in Website)
- Dateien: assets/js/consent.js, _layouts/default.html, index.html, en/index.html, _config.yml, datenschutz.md, privacy.md (Entwurf), docs/tracking-konzept-website.md, tests/consent.test.js
- Events (Whitelist): page_view, cta_click, language_switch, support_click; nur Pfad, Sprache, Ziel-Kürzel.
- Ohne Opt-in geht nichts raus: Test „Key, noch keine Entscheidung“ / „abgelehnt“ / „ohne Key“ (kein Skript, kein posthog-Objekt, kein Event).
- Tests: node --test tests/consent.test.js (7 Tests, grün). Rotprobe: Opt-in-Sperre entfernt -> Tests rot.
- Technische Entscheidung: Tests mit node:test + vm-Fake-DOM, keine neuen Abhängigkeiten.
- Key leer (Platzhalter), kein Live-Gang, kein Push.
