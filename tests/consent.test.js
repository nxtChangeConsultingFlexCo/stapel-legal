// Tests für assets/js/consent.js (STA-239). Ausführen: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets/js/consent.js'), 'utf8');

function run({ key = '', consent = null, lang = 'de' } = {}) {
  const store = consent ? { 'stapel-analytics-consent': consent } : {};
  const inserted = [], appended = [], captured = [], listeners = {};
  const mkEl = () => { const e = { style: {}, children: [], setAttribute() {}, appendChild(c) { e.children.push(c); }, remove() { e.removed = true; } }; return e; };
  const document = {
    readyState: 'complete',
    documentElement: { lang },
    currentScript: { getAttribute: (n) => (n === 'data-posthog-key' ? key : null) },
    createElement: () => { const e = mkEl(); e.parentNode = { insertBefore: (s) => inserted.push(s) }; return e; },
    getElementsByTagName: () => [{ parentNode: { insertBefore: (s) => inserted.push(s) } }],
    body: { appendChild: (c) => appended.push(c) },
    addEventListener: (t, f) => { listeners[t] = f; }
  };
  const window = { };
  const ctx = {
    document, window, location: { pathname: '/x/' },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } }
  };
  ctx.window = Object.assign(window, ctx);
  vm.runInNewContext(SRC, ctx);
  if (window.posthog) { window.posthog.capture = (n, p) => captured.push([n, p]); }
  return { window, store, inserted, appended, captured, listeners };
}

test('Syntax ok', () => { new vm.Script(SRC); });

test('ohne Key: kein Banner, kein Skript, kein Event', () => {
  const r = run({ key: '', consent: 'granted' });
  assert.equal(r.appended.length, 0);
  assert.equal(r.inserted.length, 0);
  assert.equal(r.window.posthog, undefined);
});

test('Key, aber noch keine Entscheidung: nur Banner, nichts geladen', () => {
  const r = run({ key: 'phc_test' });
  assert.equal(r.appended.length, 1);
  assert.equal(r.inserted.length, 0);
  assert.equal(r.window.posthog, undefined);
  r.window.stapelTrack('page_view');
  assert.equal(r.captured.length, 0);
});

test('abgelehnt: kein Banner, nichts geladen, kein Event', () => {
  const r = run({ key: 'phc_test', consent: 'denied' });
  assert.equal(r.appended.length, 0);
  assert.equal(r.inserted.length, 0);
  assert.equal(r.window.posthog, undefined);
});

test('Zustimmung per Klick lädt PostHog (EU-Host) und speichert granted', () => {
  const r = run({ key: 'phc_test' });
  const banner = r.appended[0];
  const yes = banner.children[2];
  yes.onclick();
  assert.equal(r.store['stapel-analytics-consent'], 'granted');
  assert.equal(r.inserted.length, 1);
  assert.match(r.inserted[0].src, /^https:\/\/eu-assets\.i\.posthog\.com\//);
});

test('Ablehnen per Klick: denied, nichts geladen', () => {
  const r = run({ key: 'phc_test' });
  r.appended[0].children[1].onclick();
  assert.equal(r.store['stapel-analytics-consent'], 'denied');
  assert.equal(r.inserted.length, 0);
});

test('bestehende Zustimmung: lädt; nur Whitelist-Events, mit Pfad/Sprache', () => {
  const r = run({ key: 'phc_test', consent: 'granted' });
  assert.equal(r.inserted.length, 1);
  r.window.posthog.capture = (n, p) => r.captured.push([n, p]);
  r.window.stapelTrack('cta_click', { target: 'appstore' });
  r.window.stapelTrack('email_entered', { target: 'a@b.at' });
  assert.deepEqual(r.captured.map((c) => c[0]), ['cta_click']);
  assert.deepEqual(Object.keys(r.captured[0][1]).sort(), ['lang', 'path', 'target']);
});
