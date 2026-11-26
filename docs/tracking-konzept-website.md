# Website-Tracking Stapel (STA-239, ADM-14 Option A)
Grundlage: Karl 16.11.2026 „ADM-14: A“. Ein Konzept STA-5 und /workspace/po/posthog-plan.md waren im Worktree nicht auffindbar; diese Liste ist deshalb eigenständig und bei Abweichung gegen STA-5 abzugleichen.

## Regeln
- Opt-in: ohne „Zustimmen“ wird kein PostHog-Skript geladen, keine Anfrage gesendet (`assets/js/consent.js`).
- EU-Hosting: `https://eu.i.posthog.com`, Assets `eu-assets.i.posthog.com`.
- Kein Key im Repo: `posthog_key` in `_config.yml` leer, `data-posthog-key` in den statischen Startseiten leer; die Build-Konfiguration setzt ihn nach Anlage des Projekts durch den IT Lead. Leerer Key = kein Banner, nichts passiert.
- Kein Cookie/localStorage von PostHog (`persistence: memory`), kein Autocapture, keine Session-Aufzeichnung, `ip: false`, `person_profiles: never`.
- Nur anonyme Nutzungsereignisse, nie Inhalte, Namen, Eingaben oder Gesundheitsdaten. Whitelist im Code.
- Einzige lokale Speicherung: `stapel-analytics-consent` (granted/denied) im Browser.

## Events (Whitelist)
| Event | Auslöser | Properties |
|---|---|---|
| page_view | Seitenaufruf nach Opt-in | path, lang |
| cta_click | Link mit `data-track="cta_click"` (z. B. App-Store-Button) | path, lang, target |
| language_switch | Link mit `data-track="language_switch"` | path, lang, target |
| support_click | Link mit `data-track="support_click"` | path, lang, target |
Die `data-track`-Attribute sind noch nicht an Links gesetzt (nur page_view aktiv); Ergänzung ist Folgearbeit.

## Offen
- Link „Analyse-Einstellung ändern“ (`data-analytics-settings`) fehlt noch in den Fußzeilen; im Datenschutz-Entwurf bereits erwähnt.
- Bannertexte sind Annahme (siehe STATUS.md).
