/* Opt-in-Einwilligung und PostHog-Lader (STA-239, ADM-14 Option A).
   Ohne Einwilligung wird KEIN Skript von PostHog geladen und KEINE Anfrage gesendet.
   Der Projektschlüssel steht nicht im Repo: Er kommt über <meta name="posthog-key"> bzw. data-Attribute
   (Build-Konfiguration). Leer = Platzhalter = es passiert nichts, auch nicht mit Einwilligung. */
(function () {
  'use strict';
  var KEY_STORE = 'stapel-analytics-consent'; // "granted" | "denied"
  var script = document.currentScript;
  var cfg = {
    key: (script && script.getAttribute('data-posthog-key')) || '',
    host: (script && script.getAttribute('data-posthog-host')) || 'https://eu.i.posthog.com',
    assets: (script && script.getAttribute('data-posthog-assets')) || 'https://eu-assets.i.posthog.com'
  };
  var de = (document.documentElement.lang || 'de').indexOf('en') !== 0;
  var T = de ? {
    text: 'Wir würden gern anonym messen, welche Seiten genutzt werden (PostHog, Server in der EU). Ohne dein Ja wird nichts geladen oder gesendet.',
    yes: 'Zustimmen', no: 'Ablehnen', more: 'Datenschutz', url: '/datenschutz/#diese-website',
    change: 'Analyse-Einstellung ändern'
  } : {
    text: 'We would like to measure anonymously which pages are used (PostHog, servers in the EU). Without your yes, nothing is loaded or sent.',
    yes: 'Accept', no: 'Decline', more: 'Privacy', url: '/privacy/#this-website',
    change: 'Change analytics setting'
  };

  function read() { try { return localStorage.getItem(KEY_STORE); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY_STORE, v); } catch (e) {} }

  var loaded = false;
  function load() {
    if (loaded || !cfg.key || read() !== 'granted') return; // harte Sperre: nur nach Opt-in und mit Key
    loaded = true;
    // Standard-Lader von PostHog (Array-Stub + Skript aus dem EU-Asset-Host)
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys getNextSurveyStep onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init(cfg.key, {
      api_host: cfg.host,
      persistence: 'memory',          // keine Cookies, kein localStorage von PostHog
      autocapture: false,             // nur die Events aus docs/tracking-konzept-website.md
      capture_pageview: false,
      disable_session_recording: true,
      ip: false,
      person_profiles: 'never'
    });
    send('page_view');
  }

  // Erlaubte Events (Whitelist, siehe Doku). Alles andere wird verworfen. Keine Inhalte, keine Namen.
  var ALLOWED = { page_view: 1, cta_click: 1, language_switch: 1, support_click: 1 };
  function send(name, props) {
    if (read() !== 'granted' || !loaded || !ALLOWED[name] || !window.posthog) return;
    var p = { path: location.pathname, lang: de ? 'de' : 'en' };
    if (props && props.target) p.target = String(props.target).slice(0, 40);
    window.posthog.capture(name, p);
  }
  window.stapelTrack = send;

  function revoke() {
    write('denied');
    if (window.posthog && window.posthog.opt_out_capturing) window.posthog.opt_out_capturing();
  }

  function banner() {
    var b = document.createElement('div');
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Analytics');
    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#fff;color:#111;border-top:1px solid #ccc;padding:12px 16px;font:14px/1.4 system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:8px;align-items:center';
    var p = document.createElement('span'); p.textContent = T.text + ' '; p.style.flex = '1 1 280px';
    var a = document.createElement('a'); a.href = T.url; a.textContent = T.more; p.appendChild(a);
    function btn(label, val) {
      var x = document.createElement('button'); x.type = 'button'; x.textContent = label;
      x.style.cssText = 'padding:6px 14px;font:inherit;cursor:pointer';
      x.onclick = function () { write(val); b.remove(); if (val === 'granted') load(); };
      return x;
    }
    b.appendChild(p); b.appendChild(btn(T.no, 'denied')); b.appendChild(btn(T.yes, 'granted'));
    document.body.appendChild(b);
  }

  function ready() {
    if (!cfg.key) return;                    // Platzhalter: kein Banner, keine Anfrage
    var c = read();
    if (c === 'granted') load(); else if (c !== 'denied') banner();
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('a[data-track]');
      if (el) send(el.getAttribute('data-track'), { target: el.getAttribute('data-track-target') });
      if (e.target.closest && e.target.closest('[data-analytics-settings]')) { e.preventDefault(); revoke(); banner(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
