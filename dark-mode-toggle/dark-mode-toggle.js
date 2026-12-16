/**
 * ============================================================
 * DARK MODE TOGGLE — Anavo Tech
 * ============================================================
 * @version  2.0.0
 * @author   Anavo Tech
 * @license  Commercial — plugins.anavo.tech
 *
 * EFFECT:
 *   Real dark mode for Squarespace 7.1. Every section (and the header) is
 *   moved to a dark colour theme from the site's OWN palette, so text,
 *   buttons, forms and links keep their contrast. Toggles can live in the
 *   header, in a menu link, in the mobile menu, in any link on the page,
 *   or as a floating button.
 *
 * INSTALL:
 *   Paste the <script> tag in Code Injection → HEADER (no flash of light
 *   mode). Footer also works, with a short flash on load.
 *
 * PARAMETERS (all optional, URL query string on the script src):
 *   ── How dark mode is built ─────────────────────────────────
 *   mode          auto | simple | custom | flip | colors      default: auto
 *                   auto   = pick the best dark theme of your palette for each section
 *                   simple = every light section uses `darkTheme`
 *                   custom = your own map in `map` (unlisted themes use auto)
 *                   flip   = invert the palette (white↔black, light accent↔dark accent);
 *                            themes edited with custom colours outside the palette are not affected
 *                   colors = v1 behaviour: plain body colours (lightBg/darkBg/...)
 *   darkTheme     simple mode target: black|black-bold|dark|dark-bold  default: black
 *   map           custom mode, e.g. white:black,light:dark-bold,bright:keep
 *   ── When it is dark ────────────────────────────────────────
 *   default       auto (follow the device) | light | dark      default: auto
 *   remember      remember the visitor's choice across visits  default: true
 *   schedule      dark between darkFrom and darkUntil          default: false
 *   darkFrom      HH:MM                                        default: 19:00
 *   darkUntil     HH:MM                                        default: 07:00
 *   off           pages without dark mode, comma separated, * = prefix  e.g. /shop*,/legal
 *   ── Where the toggle appears ───────────────────────────────
 *   headerIcon    icon in the header (desktop + mobile)        default: true
 *   headerIconAlways  keep the header icon even when a menu link is a toggle  default: false
 *   navLink       a menu item named `navLabel` becomes a toggle  default: true
 *   navLabel      menu item text to replace                    default: Dark Mode
 *   links         links to #dark-mode / #light-mode / #dark-mode-auto act as toggles  default: true
 *   menuRow       switch + "Auto" row in the mobile menu       default: true
 *   floating      floating button                              default: false
 *   corner        br | bl | tr | tl                            default: br
 *   offset        distance from the corner, px                 default: 20
 *   keyboard      Alt+Shift+key shortcut                       default: false
 *   key           shortcut letter                              default: d
 *   ── How the toggle looks ───────────────────────────────────
 *   style         icon | switch | text | pill                  default: icon
 *   size          s | m | l                                    default: m
 *   toggleColors  site (inherit) | own (btnBg / btnText)       default: site
 *   btnBg         own colours: background                      default: #1a1a1a
 *   btnText       own colours: icon/text                       default: #ffffff
 *   textOnMobile  show the pill label on small screens         default: true
 *   labelDark / labelLight / labelAuto    visible labels       default: Dark mode / Light mode / Auto
 *   ariaDark / ariaLight / ariaAuto       screen-reader labels default: Switch to dark mode / Switch to light mode / Follow my device setting
 *   ── Details ────────────────────────────────────────────────
 *   logo          swap | invert | none                         default: swap
 *                   swap: put <div id="anavo-dark-logo"><img src="…"><img src="…mobile"></div>
 *                   anywhere on the page (Code Injection is fine). It stays hidden and
 *                   replaces the header logo in dark mode. Images whose alt text starts
 *                   with "dark:" only show in dark mode, "light:" only in light mode.
 *   dimImages     dim photos slightly in dark mode             default: false
 *   dimStrength   0–60 (%)                                     default: 15
 *   keepPrefix    sections whose anchor id starts with this keep their colours  default: keep
 *                   (or add data-anavo-dm-keep to any element inside the section)
 *   navLight / navDark   force the header link colour per mode (beats theme CSS that
 *                   hard-codes a colour with !important)       default: none
 *   transition    animate the switch                           default: true
 *   themeColor    update <meta name="theme-color">            default: true
 *   analytics     send dark_mode_toggle to dataLayer / gtag    default: true
 *   ── v1 parameters (still supported) ────────────────────────
 *   position, lightBg, darkBg, lightText, darkText, size (px)
 *     If any of these is present and `mode` is not, the plugin runs exactly
 *     like v1 (floating button + body colours).
 *   domain        license check hostname (supabaseUrl / supabaseKey: accepted, unused)
 *
 * JS API:  window.AnavoDarkMode.set('dark'|'light'|'auto') · .toggle() · .status() · .refresh()
 * EVENT:   document 'anavo:darkmode'  (detail: { mode, choice })
 * ============================================================
 */

;(function () {
  'use strict';

  var PLUGIN_ID = 'DarkModeToggle';
  var VERSION   = '2.0.0';

  var W = window, D = document, ROOT = D.documentElement;

  // ─────────────────────────────────────────────────────────────────
  // 1. SCRIPT REF + PARAM PARSING
  // ─────────────────────────────────────────────────────────────────

  var scriptEl = D.currentScript || (function () {
    var all = D.querySelectorAll('script[src*="dark-mode-toggle"]');
    return all[all.length - 1];
  })();

  var params;
  try { params = new URL(scriptEl.src).searchParams; }
  catch (e) { params = new URLSearchParams(); }

  function p(key, fallback) {
    var v = params.get(key);
    if (v === null || v === '') return fallback;
    try { return decodeURIComponent(v).trim(); } catch (e) { return String(v).trim(); }
  }
  function flag(key, fallback) {
    var v = params.get(key);
    if (v === null || v === '') return fallback;
    return !/^(false|0|no|off)$/i.test(v);
  }
  function num(key, fallback, min, max) {
    var n = parseFloat(p(key, ''));
    if (isNaN(n)) n = fallback;
    return Math.max(min, Math.min(max, n));
  }
  function hex(key, fallback) {
    var v = p(key, '');
    return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : fallback;
  }

  var LEGACY_KEYS = ['position', 'lightBg', 'darkBg', 'lightText', 'darkText'];
  var legacy = !params.has('mode') && LEGACY_KEYS.some(function (k) { return params.has(k); });
  var legacyCorner = { 'bottom-right': 'br', 'bottom-left': 'bl', 'top-right': 'tr', 'top-left': 'tl' };
  var rawSize = p('size', 'm');

  var CFG = {
    domain:        p('domain', W.location.hostname),

    mode:          legacy ? 'colors' : String(p('mode', 'auto')).toLowerCase(),
    darkTheme:     p('darkTheme', 'black'),
    map:           p('map', ''),

    def:           String(p('default', 'auto')).toLowerCase(),
    remember:      flag('remember', true),
    schedule:      flag('schedule', false),
    darkFrom:      p('darkFrom', '19:00'),
    darkUntil:     p('darkUntil', '07:00'),
    off:           p('off', ''),

    headerIcon:    legacy ? false : flag('headerIcon', true),
    headerAlways:  flag('headerIconAlways', false),
    navLink:       flag('navLink', true),
    navLabel:      p('navLabel', 'Dark Mode'),
    links:         flag('links', true),
    menuRow:       legacy ? false : flag('menuRow', true),
    floating:      legacy ? true : flag('floating', false),
    corner:        legacy ? (legacyCorner[p('position', 'bottom-right')] || 'br') : p('corner', 'br'),
    offset:        num('offset', 20, 0, 200),
    keyboard:      flag('keyboard', false),
    key:           String(p('key', 'd')).charAt(0).toLowerCase() || 'd',

    style:         String(p('style', 'icon')).toLowerCase(),
    size:          /^\d/.test(rawSize) ? 'px' : String(rawSize).toLowerCase(),
    sizePx:        /^\d/.test(rawSize) ? parseInt(rawSize, 10) : 0,
    ownColors:     String(p('toggleColors', 'site')).toLowerCase() === 'own',
    btnBg:         hex('btnBg', '#1a1a1a'),
    btnText:       hex('btnText', '#ffffff'),
    textOnMobile:  flag('textOnMobile', true),
    labelDark:     p('labelDark', 'Dark mode'),
    labelLight:    p('labelLight', 'Light mode'),
    labelAuto:     p('labelAuto', 'Auto'),
    ariaDark:      p('ariaDark', 'Switch to dark mode'),
    ariaLight:     p('ariaLight', 'Switch to light mode'),
    ariaAuto:      p('ariaAuto', 'Follow my device setting'),

    logo:          String(p('logo', 'swap')).toLowerCase(),
    dim:           flag('dimImages', false),
    dimStrength:   num('dimStrength', 15, 0, 60),
    keepPrefix:    String(p('keepPrefix', 'keep')).toLowerCase(),
    navLight:      hex('navLight', ''),
    navDark:       hex('navDark', ''),
    transition:    flag('transition', true),
    themeColor:    flag('themeColor', true),
    analytics:     flag('analytics', true),

    lightBg:       hex('lightBg', '#ffffff'),
    darkBg:        hex('darkBg', '#111111'),
    lightText:     hex('lightText', '#111111'),
    darkText:      hex('darkText', '#f0ede8')
  };
  if (!/^(br|bl|tr|tl)$/.test(CFG.corner)) CFG.corner = 'br';
  if (!/^(auto|simple|custom|flip|colors)$/.test(CFG.mode)) CFG.mode = 'auto';
  if (!/^(icon|switch|text|pill)$/.test(CFG.style)) CFG.style = 'icon';
  if (!/^(swap|invert|none)$/.test(CFG.logo)) CFG.logo = 'swap';

  // ─────────────────────────────────────────────────────────────────
  // 2. IDEMPOTENCY GUARD
  // ─────────────────────────────────────────────────────────────────

  W.AnavoPluginState = W.AnavoPluginState || {};
  if (W.AnavoPluginState[PLUGIN_ID]) return;
  W.AnavoPluginState[PLUGIN_ID] = { version: VERSION, active: true };

  // ─────────────────────────────────────────────────────────────────
  // 3. LICENSE CHECK — shared AnavoLicenseManager (non-blocking)
  // ─────────────────────────────────────────────────────────────────
  // Same path as every other commercial plugin: _shared/licensing.min.js
  // checks this domain against api.anavo.tech, lets preview/dev hosts
  // through and shows the shared unlicensed notice. It never blocks the effect.
  // supabaseUrl / supabaseKey from v1 snippets are still accepted, but unused.

  var LICENSING_SRC = 'https://cdn.jsdelivr.net/gh/clonegarden/squarespaceplugins@latest/_shared/licensing.min.js';
  var LICENSES_JSON = 'https://cdn.jsdelivr.net/gh/clonegarden/squarespaceplugins@latest/_shared/licenses.json';

  function checkLicense() {
    try {
      var run = function () {
        try {
          var lm = new W.AnavoLicenseManager(PLUGIN_ID, VERSION, { licenseServer: LICENSES_JSON, showUI: true });
          lm.init();
        } catch (e) {
          console.warn('[Anavo ' + PLUGIN_ID + '] License init error:', e.message);
        }
      };
      if (W.AnavoLicenseManager) { run(); return; }
      var pending = D.querySelector('script[src="' + LICENSING_SRC + '"]');
      if (pending) { pending.addEventListener('load', run); return; }
      var s = D.createElement('script');
      s.src = LICENSING_SRC;
      s.async = true;
      s.onload = run;
      s.onerror = function () { console.warn('[Anavo ' + PLUGIN_ID + '] Could not load licensing module'); };
      D.head.appendChild(s);
    } catch (e) {}
  }

  // ─────────────────────────────────────────────────────────────────
  // 4. CONSTANTS + STATE
  // ─────────────────────────────────────────────────────────────────

  var THEME   = 'data-section-theme';
  var ORIG    = 'data-anavo-dm-orig';     // original theme of a remapped element
  var KEEP    = 'data-anavo-dm-keep';     // user marker: keep this section as designed
  var KEPT    = 'data-anavo-dm-kept';     // plugin marker on a kept section
  var OURS    = 'data-anavo-dm';          // marks nodes the plugin created
  var TOGGLE  = 'data-anavo-dm-toggle';   // toggle | dark | light | auto
  var STATE   = 'data-anavo-dm-state';    // on <html>: light | dark | off
  var STORE_KEY = 'anavo-dm-choice';
  var LOGO_KEY  = 'anavo-dm-logo';

  // Squarespace 7.1 colour themes, lightest first
  var THEMES = ['', 'white', 'white-bold', 'light', 'light-bold', 'bright-inverse', 'bright', 'dark', 'dark-bold', 'black', 'black-bold'];
  // Conventional counterpart, used as a tie-breaker and before the palette is measured
  var COUNTERPART = { '': 'black', 'white': 'black', 'white-bold': 'black-bold', 'light': 'dark', 'light-bold': 'dark-bold', 'bright': 'dark', 'bright-inverse': 'black' };
  var PALETTE_PAIRS = [['white', 'black'], ['lightAccent', 'darkAccent'], ['safeLightAccent', 'safeDarkAccent'], ['safeInverseLightAccent', 'safeInverseDarkAccent']];

  var HEADER_LOGO = '#header .header-title-logo img, #header .header-mobile-logo img, #header .header-title-logo source, #header .header-mobile-logo source';
  var NAV_LINKS   = '.header-nav-item > a, .header-nav-folder-item > a, .header-menu-nav-item > a';

  var store = (function () {
    try { var s = CFG.remember ? W.localStorage : W.sessionStorage; s.getItem('x'); return s; }
    catch (e) { return null; }
  })();

  var isDark    = false;
  var choice    = readChoice();        // 'dark' | 'light' | null (= automatic)
  var editing   = false;
  var pageOff   = matchesOffList(W.location.pathname);
  var palette   = {};                  // theme -> measured colours
  var themeMap  = {};                  // light theme -> dark theme
  var defaultTheme = '';               // the named theme the page uses when a section has no theme
  var measured  = false;
  var lastSet   = new WeakMap();         // element -> theme value the plugin wrote
  var darkLogo  = readLogoCache();
  var styleEl   = null;
  var floatBtn  = null;
  var animTimer = 0;
  var deviceMQ  = W.matchMedia ? W.matchMedia('(prefers-color-scheme: dark)') : null;
  var motionMQ  = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // ─────────────────────────────────────────────────────────────────
  // 5. SMALL HELPERS
  // ─────────────────────────────────────────────────────────────────

  function all(sel, root) {
    try { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }
    catch (e) { return []; }
  }
  function ours(el) { return el && el.nodeType === 1 && (el.hasAttribute(OURS) || !!el.closest('[' + OURS + ']')); }
  function onReady(fn) { D.readyState === 'loading' ? D.addEventListener('DOMContentLoaded', fn) : fn(); }

  function readChoice() {
    if (!store) return null;
    try {
      var v = store.getItem(STORE_KEY);
      if (v === null) {
        var old = W.localStorage.getItem('anavo-theme');      // v1 key
        if (old === 'dark' || old === 'light') v = old;
      }
      return v === 'dark' || v === 'light' ? v : null;
    } catch (e) { return null; }
  }
  function writeChoice(v) {
    if (!store) return;
    try { v ? store.setItem(STORE_KEY, v) : store.removeItem(STORE_KEY); } catch (e) {}
  }
  function readLogoCache() {
    try { return JSON.parse(W.localStorage.getItem(LOGO_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeLogoCache(v) {
    try { v ? W.localStorage.setItem(LOGO_KEY, JSON.stringify(v)) : W.localStorage.removeItem(LOGO_KEY); } catch (e) {}
  }

  function normPath(path) {
    path = String(path || '').trim().toLowerCase().replace(/^https?:\/\/[^\/]+/, '').replace(/[?#].*$/, '');
    if (path.charAt(0) !== '/') path = '/' + path;
    return path.length > 1 ? path.replace(/\/+$/, '') : path;
  }
  function matchesOffList(path) {
    if (!CFG.off) return false;
    var here = normPath(path);
    return CFG.off.split(',').some(function (rule) {
      rule = rule.trim();
      if (!rule) return false;
      var prefix = /\*$/.test(rule);
      var r = normPath(rule.replace(/\*+$/, ''));
      return prefix ? here.indexOf(r) === 0 : here === r;
    });
  }

  function minutes(hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    return m ? (+m[1]) * 60 + (+m[2]) : -1;
  }
  function inSchedule() {
    var from = minutes(CFG.darkFrom), until = minutes(CFG.darkUntil);
    if (from < 0 || until < 0 || from === until) return false;
    var d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    return from < until ? (now >= from && now < until) : (now >= from || now < until);
  }

  /** Should the page be dark right now? */
  function wantDark() {
    if (pageOff || editing) return false;
    if (choice) return choice === 'dark';
    if (CFG.schedule) return inSchedule();
    if (CFG.def === 'dark') return true;
    if (CFG.def === 'light') return false;
    return !!(deviceMQ && deviceMQ.matches);
  }

  // colour maths (WCAG relative luminance, CIE lightness)
  function parseRGB(str) {
    var n = String(str || '').match(/[\d.]+/g);
    if (!n || n.length < 3) return null;
    if (n.length > 3 && +n[3] === 0) return null;
    return [+n[0], +n[1], +n[2]];
  }
  function lum(rgb) {
    var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var la = lum(a), lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  function lightness(rgb) {
    var y = lum(rgb);
    return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
  }

  // ─────────────────────────────────────────────────────────────────
  // 6. PALETTE MEASUREMENT + THEME MAP
  // ─────────────────────────────────────────────────────────────────

  /** Reads the real colours of every Squarespace theme from the site's own CSS. */
  function measurePalette() {
    var host = D.body || ROOT;
    var hadRootTheme = ROOT.hasAttribute(THEME), rootTheme = ROOT.getAttribute(THEME);
    if (hadRootTheme) ROOT.removeAttribute(THEME);         // measure against the untouched page

    var box = D.createElement('div');
    box.setAttribute(OURS, '');
    box.style.cssText = 'display:none!important';
    THEMES.forEach(function (t) {
      var i = D.createElement('i');
      if (t) i.setAttribute(THEME, t);
      i.style.cssText = 'background-color:var(--siteBackgroundColor);color:var(--paragraphMediumColor);' +
                        'border-color:var(--headingLargeColor);outline-color:var(--navigationLinkColor);' +
                        'text-decoration-color:var(--primaryButtonBackgroundColor)';
      box.appendChild(i);
    });
    host.appendChild(box);

    var out = {}, ok = false;
    THEMES.forEach(function (t, idx) {
      var cs = getComputedStyle(box.children[idx]);
      var bg = parseRGB(cs.backgroundColor), fg = parseRGB(cs.color);
      if (!bg || !fg) return;
      var head = parseRGB(cs.borderTopColor) || fg, nav = parseRGB(cs.outlineColor) || fg, btn = parseRGB(cs.textDecorationColor);
      ok = true;
      out[t] = {
        key: cs.backgroundColor + '|' + cs.color,
        bg: cs.backgroundColor,
        L: lightness(bg),
        text: Math.min(contrast(bg, fg), contrast(bg, nav)),
        head: contrast(bg, head),
        btn: btn ? contrast(bg, btn) : 21,
        dark: lum(bg) < 0.18 && lum(fg) > lum(bg)
      };
    });
    box.remove();
    if (hadRootTheme) ROOT.setAttribute(THEME, rootTheme);

    if (!ok) return false;
    palette = out;
    defaultTheme = '';
    if (palette['']) {
      for (var i = 1; i < THEMES.length; i++) {
        if (palette[THEMES[i]] && palette[THEMES[i]].key === palette[''].key) { defaultTheme = THEMES[i]; break; }
      }
    }
    return true;
  }

  function darkCandidates() {
    var tiers = [
      function (t) { return !/^bright/.test(t) && palette[t].text >= 4.5 && palette[t].btn >= 3; },
      function (t) { return palette[t].text >= 4.5 && palette[t].btn >= 3; },
      function (t) { return palette[t].text >= 4.5; },
      function (t) { return palette[t].text >= 3; }
    ];
    var pool = THEMES.filter(function (t) { return t && palette[t] && palette[t].dark; });
    for (var i = 0; i < tiers.length; i++) {
      var c = pool.filter(tiers[i]);
      if (c.length) return c;
    }
    return [];
  }

  function bestDarkFor(src, candidates) {
    var name = src || defaultTheme;
    var info = palette[src];
    if (!info) return COUNTERPART[name] || 'black';
    if (info.dark) return src;                             // already dark: leave it
    if (!candidates.length) return COUNTERPART[name] || 'black';
    var target = 100 - info.L, bold = /bold/.test(name), best = null, score = Infinity;
    candidates.forEach(function (c) {
      var s = Math.abs(palette[c].L - target);
      if (/bold/.test(c) !== bold) s += 6;                 // keep "bold" sections bold
      if (COUNTERPART[name] === c) s -= 8;                 // prefer the designer's counterpart
      if (/^bright/.test(c)) s += 10;
      if (palette[c].head < 3) s += 12;                    // headings must stay readable
      if (s < score) { score = s; best = c; }
    });
    return best || COUNTERPART[name] || 'black';
  }

  function buildMap() {
    themeMap = {};
    var candidates = darkCandidates();
    var custom = {};
    if (CFG.mode === 'custom' && CFG.map) {
      CFG.map.split(',').forEach(function (pair) {
        var kv = pair.split(':');
        if (kv.length === 2) custom[kv[0].trim().toLowerCase()] = kv[1].trim().toLowerCase();
      });
    }
    THEMES.forEach(function (t) {
      var name = t || defaultTheme;
      var info = palette[t];
      var target;
      if (CFG.mode === 'flip' || CFG.mode === 'colors') target = t;
      else if (CFG.mode === 'simple') target = (info && info.dark) ? t : CFG.darkTheme;
      else if (CFG.mode === 'custom' && (custom[t] !== undefined || custom[name] !== undefined)) {
        target = custom[t] !== undefined ? custom[t] : custom[name];
        if (target === 'keep') target = t;
      }
      else target = measured ? bestDarkFor(t, candidates) : (COUNTERPART[t] !== undefined && !(info && info.dark) ? COUNTERPART[t] : t);
      themeMap[t] = target;
    });
  }
  function mapped(theme) { return themeMap.hasOwnProperty(theme || '') ? themeMap[theme || ''] : (theme || ''); }

  // ─────────────────────────────────────────────────────────────────
  // 7. CSS
  // ─────────────────────────────────────────────────────────────────

  function sizePx() {
    if (CFG.size === 'px') return Math.max(16, Math.min(40, Math.round(CFG.sizePx * 0.42)));
    return { s: 16, m: 20, l: 24 }[CFG.size] || 20;
  }

  function buildCSS() {
    var dk = 'html[' + STATE + '=dark] ', lt = 'html[' + STATE + '=light] ';
    var ico = sizePx(), u = function (f) { return Math.round(ico * f) + 'px'; };
    var popups = ':is(.sqs-cookie-banner-v2,.sqs-popup-overlay-content):not([' + THEME + '])';
    var css = '';

    // the hidden dark logo source never shows
    css += '#anavo-dark-logo,#dark-logo{display:none!important}';
    css += dk + '{color-scheme:dark}';

    if (CFG.mode !== 'colors') {
      // header style variables (solid / gradient headers ignore section themes)
      css += dk + '#header{--solidHeaderBackgroundColor:var(--siteBackgroundColor)!important;' +
             '--gradientHeaderBackgroundColor:var(--siteBackgroundColor)!important;' +
             '--solidHeaderNavigationColor:var(--navigationLinkColor)!important;' +
             '--gradientHeaderNavigationColor:var(--navigationLinkColor)!important}';
      // popups and cookie banner without their own theme
      css += dk + popups + '{background-color:var(--siteBackgroundColor)!important;color:var(--paragraphMediumColor)!important}';
      css += dk + popups + ' :is(h1,h2,h3,h4,p){color:inherit!important}';
    } else {
      // v1 behaviour: plain body colours
      css += 'body{transition:background-color .4s ease,color .4s ease!important;background-color:' + CFG.lightBg + '!important;color:' + CFG.lightText + '!important}';
      css += dk + 'body{background-color:' + CFG.darkBg + '!important;color:' + CFG.darkText + '!important}';
    }

    // forced header link colours (beat theme CSS with hard-coded !important colours)
    var navSel = function (pre) {
      return [' .header-nav-item>a', ' .header-nav-folder-title', ' .header-actions a', ' .user-accounts-text-link',
              ' .header-menu-nav-item>a', ' .header-burger-btn', ' [' + TOGGLE + ']'].map(function (s) { return pre + '#header' + s; }).join(',');
    };
    if (CFG.navLight) css += navSel(lt) + '{color:' + CFG.navLight + '!important}' + lt + '#header .burger-inner>div{background-color:' + CFG.navLight + '!important}';
    if (CFG.navDark)  css += navSel(dk) + '{color:' + CFG.navDark + '!important}'  + dk + '#header .burger-inner>div{background-color:' + CFG.navDark + '!important}';

    // images that only belong to one mode
    css += lt + '.fe-block:has(>.image-block img[alt^="dark:" i]),' + lt + '.sqs-block.image-block:has(img[alt^="dark:" i]),' +
           dk + '.fe-block:has(>.image-block img[alt^="light:" i]),' + dk + '.sqs-block.image-block:has(img[alt^="light:" i]){display:none!important}';

    // logo
    if (CFG.logo === 'invert') css += dk + '#header :is(.header-title-logo,.header-mobile-logo) img{filter:invert(1) hue-rotate(180deg)!important}';
    css += 'html[data-anavo-dm-logo-wait] #header :is(.header-title-logo,.header-mobile-logo) img{visibility:hidden!important}';

    // dim photos
    if (CFG.dim) css += dk + ':is(#page,#footer-sections) section:not([' + KEPT + ']) img{filter:brightness(' + (1 - CFG.dimStrength / 100) + ')!important}';

    // switch animation
    css += 'html.anavo-dm-anim,html.anavo-dm-anim body,html.anavo-dm-anim [' + THEME + '],html.anavo-dm-anim [' + THEME + '] *{' +
           'transition:background-color .35s ease,color .35s ease,border-color .35s ease,fill .35s ease!important}';
    css += '@media (prefers-reduced-motion:reduce){html.anavo-dm-anim,html.anavo-dm-anim *{transition:none!important}}';

    // toggles
    css += 'html[' + STATE + '=off] [' + TOGGLE + ']{display:none!important}';
    css += '[' + TOGGLE + ']{cursor:pointer!important}';
    css += '[' + TOGGLE + ']:focus-visible{outline:2px solid currentColor!important;outline-offset:2px!important}';
    css += '.anavo-dm-btn{appearance:none!important;-webkit-appearance:none!important;background:none!important;border:0!important;margin:0!important;padding:0!important;' +
           'font:inherit!important;color:inherit!important;line-height:1!important;display:inline-flex!important;align-items:center!important;justify-content:center!important}';
    css += '.anavo-dm-ui{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:.45em!important;min-width:44px!important;min-height:44px!important;' +
           'vertical-align:middle!important;line-height:1!important;color:' + (CFG.ownColors ? CFG.btnText : 'inherit') + '!important}';
    css += '.anavo-dm-ui svg{width:' + ico + 'px!important;height:' + ico + 'px!important;flex:none!important;fill:none!important;stroke:currentColor!important;stroke-width:1.8!important;stroke-linecap:round!important}';
    css += '.anavo-dm-ui .anavo-dm-moon{fill:currentColor!important;stroke:none!important}';
    css += 'html:not([' + STATE + '=dark]) .anavo-dm-ui>.anavo-dm-sun,html[' + STATE + '=dark] .anavo-dm-ui>.anavo-dm-moon{display:none!important}';
    css += '.anavo-dm-label{white-space:nowrap!important}';
    css += '.anavo-dm-sr{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important}';
    css += '.anavo-dm-pill{padding:0 .9em!important;border-radius:99px!important;min-height:' + Math.max(36, ico + 18) + 'px!important;' +
           (CFG.ownColors ? 'background:' + CFG.btnBg + '!important' : 'border:1px solid currentColor!important') + '}';
    if (!CFG.textOnMobile) css += '@media (max-width:480px){.anavo-dm-pill .anavo-dm-label{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important}}';
    css += '.anavo-dm-switch{position:relative!important;display:inline-flex!important;align-items:center!important;justify-content:space-between!important;box-sizing:border-box!important;' +
           'width:' + u(2.5) + '!important;height:' + u(1.35) + '!important;padding:0 ' + u(0.2) + '!important;border-radius:99px!important;' +
           (CFG.ownColors ? 'background:' + CFG.btnBg + '!important' : 'border:1.5px solid currentColor!important') + '}';
    css += '.anavo-dm-switch svg{width:' + u(0.7) + '!important;height:' + u(0.7) + '!important}';
    css += '.anavo-dm-knob{position:absolute!important;top:50%!important;left:' + u(0.14) + '!important;width:' + u(0.98) + '!important;height:' + u(0.98) + '!important;' +
           'margin-top:-' + u(0.49) + '!important;border-radius:50%!important;background:currentColor!important;transition:transform .25s ease!important}';
    css += dk + '.anavo-dm-knob{transform:translateX(' + u(1.16) + ')!important}';
    css += '@media (prefers-reduced-motion:reduce){.anavo-dm-knob{transition:none!important}}';
    css += '.anavo-dm-hd,.anavo-dm-hm{display:flex!important;align-items:center!important}';
    css += '.anavo-dm-hm{margin-left:auto!important}';
    css += '[data-anavo-dm-hide]{display:none!important}';
    css += '.anavo-dm-row{display:flex!important;align-items:center!important;gap:12px!important;flex-wrap:wrap!important}';
    css += '.anavo-dm-row .anavo-dm-label{font-size:max(1em,18px)!important}';
    css += '.anavo-dm-auto{font-size:max(.6em,16px)!important;text-decoration:underline!important;min-height:44px!important}';

    if (CFG.floating) {
      var c = CFG.corner, fsz = CFG.size === 'px' ? CFG.sizePx + 'px' : 'auto';
      css += '.anavo-dm-float{position:fixed!important;z-index:9990!important;' +
             (c.charAt(0) === 'b' ? 'bottom' : 'top') + ':calc(' + CFG.offset + 'px + var(--anavo-dm-lift,0px))!important;' +
             (c.charAt(1) === 'r' ? 'right' : 'left') + ':' + CFG.offset + 'px!important;' +
             'min-width:' + fsz + '!important;min-height:' + fsz + '!important;border-radius:99px!important;box-shadow:0 2px 10px rgba(0,0,0,.25)!important;' +
             (CFG.ownColors ? 'background:' + CFG.btnBg + '!important;color:' + CFG.btnText + '!important'
                            : 'background:var(--siteBackgroundColor,#fff)!important;color:var(--paragraphMediumColor,#111)!important;border:1px solid currentColor!important') + '}';
    }
    css += '@media print{[' + OURS + ']{display:none!important}}';
    return css;
  }

  function injectStyles() {
    var old = D.getElementById('anavo-dmt-styles');
    if (old) old.remove();
    styleEl = D.createElement('style');
    styleEl.id = 'anavo-dmt-styles';
    styleEl.setAttribute(OURS, '');
    styleEl.textContent = buildCSS();
    (D.head || ROOT).appendChild(styleEl);
  }

  /** flip mode: swap the palette variables at the root, restore them inside kept sections */
  function flipCSS() {
    var cs = getComputedStyle(ROOT), swap = '', keep = '';
    PALETTE_PAIRS.forEach(function (pair) {
      var a = cs.getPropertyValue('--' + pair[0] + '-hsl').trim(), b = cs.getPropertyValue('--' + pair[1] + '-hsl').trim();
      if (!a || !b) return;
      swap += '--' + pair[0] + '-hsl:' + b + ';--' + pair[1] + '-hsl:' + a + ';';
      keep += '--' + pair[0] + '-hsl:' + a + ';--' + pair[1] + '-hsl:' + b + ';';
    });
    if (!swap) return '';
    return 'html[' + STATE + '=dark]{' + swap + '}html[' + STATE + '=dark] [' + KEPT + ']{' + keep + '}';
  }

  // ─────────────────────────────────────────────────────────────────
  // 8. APPLYING THEMES
  // ─────────────────────────────────────────────────────────────────

  function keptSection(el) {
    var sec = el.closest ? el.closest('section') : null;
    if (!sec) return null;
    if (sec.hasAttribute(KEEP) || sec.querySelector('[' + KEEP + ']:not(section)')) return sec;
    var id = (sec.id || '').toLowerCase();
    return CFG.keepPrefix && id.indexOf(CFG.keepPrefix) === 0 ? sec : null;
  }

  function setTheme(el, value) {
    if (el.getAttribute(THEME) !== value) el.setAttribute(THEME, value);
    lastSet.set(el, value);
  }

  /** Move one element to its dark theme (remembering the original). */
  function darken(el) {
    if (el === ROOT || el.nodeType !== 1 || !el.hasAttribute(THEME) || ours(el)) return;
    if (CFG.mode === 'colors') return;
    var orig = el.hasAttribute(ORIG) ? el.getAttribute(ORIG) : (el.getAttribute(THEME) || '');
    if (!el.hasAttribute(ORIG)) el.setAttribute(ORIG, orig);
    var sec = keptSection(el);
    if (sec && (sec === el || sec.contains(el))) {
      if (sec === el) el.setAttribute(KEPT, '');
      // an unthemed kept section must not inherit the dark root: pin the light default
      setTheme(el, orig || defaultTheme || orig);
      return;
    }
    if (CFG.mode === 'flip') return;
    setTheme(el, mapped(orig));
  }

  function restore(el) {
    if (el.hasAttribute(ORIG)) {
      el.setAttribute(THEME, el.getAttribute(ORIG));
      el.removeAttribute(ORIG);
    }
    lastSet.delete(el);
  }

  /** Squarespace (or another script) changed a theme while we are dark: adopt it as the new original. */
  function onExternalThemeChange(el) {
    var now = el.getAttribute(THEME) || '';
    if (lastSet.get(el) === now) return;
    var orig = now;
    // dynamic headers copy the theme of the section underneath; that section is already remapped
    if (el.id === 'header') {
      var under = all('[' + ORIG + ']').filter(function (s) { return s !== el && s.getAttribute(THEME) === now; })[0];
      if (under) orig = under.getAttribute(ORIG);
    }
    el.setAttribute(ORIG, orig);
    darken(el);
  }

  function applyMode(animate) {
    if (animate && CFG.transition && !(motionMQ && motionMQ.matches)) {
      ROOT.classList.add('anavo-dm-anim');
      clearTimeout(animTimer);
      animTimer = setTimeout(function () { ROOT.classList.remove('anavo-dm-anim'); }, 450);
    }
    isDark = wantDark();
    ROOT.setAttribute(STATE, pageOff ? 'off' : (isDark ? 'dark' : 'light'));
    if (D.body) { if (isDark) D.body.setAttribute('data-anavo-dark', ''); else D.body.removeAttribute('data-anavo-dark'); }   // v1 attribute

    if (isDark && CFG.mode !== 'colors' && CFG.mode !== 'flip') {
      var rootTarget = mapped('');
      if (rootTarget) setTheme(ROOT, rootTarget); else ROOT.removeAttribute(THEME);
      all('[' + THEME + ']').forEach(darken);
    } else if (isDark && CFG.mode === 'flip') {
      all('[' + THEME + ']').forEach(darken);           // only marks kept sections
    } else {
      if (ROOT.hasAttribute(THEME)) ROOT.removeAttribute(THEME);
      lastSet.delete(ROOT);
      all('[' + ORIG + '],[' + KEPT + ']').forEach(function (el) { restore(el); el.removeAttribute(KEPT); });
    }

    swapLogos();
    updateMeta();
    updateToggles();
    try { D.dispatchEvent(new CustomEvent('anavo:darkmode', { detail: { mode: isDark ? 'dark' : 'light', choice: choice || 'auto' } })); } catch (e) {}
  }

  function updateMeta() {
    setMeta('color-scheme', isDark ? 'dark' : 'only light');
    if (!CFG.themeColor) return;
    var key = isDark ? mapped('') : '';
    var info = palette[key] || palette[''];
    if (CFG.mode === 'colors') setMeta('theme-color', isDark ? CFG.darkBg : CFG.lightBg);
    else if (info) setMeta('theme-color', info.bg);
  }
  var metas = {};
  function setMeta(name, content) {
    if (!D.head) return;
    var m = metas[name];
    if (!m) {
      m = metas[name] = D.createElement('meta');
      m.setAttribute('name', name);
      m.setAttribute(OURS, '');
      D.head.appendChild(m);
    }
    m.setAttribute('content', content);
  }

  // ─────────────────────────────────────────────────────────────────
  // 9. LOGO
  // ─────────────────────────────────────────────────────────────────

  function readDarkLogoSource() {
    var holder = D.getElementById('anavo-dark-logo') || D.getElementById('dark-logo');
    if (!holder) return;
    var imgs = all('img', holder);
    var src = function (img) {
      var s = img.getAttribute('data-image') || img.getAttribute('data-src') || img.getAttribute('src') || '';
      return s ? { s: s, ss: img.getAttribute('srcset') || '' } : null;
    };
    var d = imgs[0] && src(imgs[0]);
    if (!d) return;
    var next = { d: d, m: (imgs[1] && src(imgs[1])) || d };
    if (JSON.stringify(next) !== JSON.stringify(darkLogo)) { darkLogo = next; writeLogoCache(darkLogo); }
  }

  function swapLogos() {
    if (CFG.logo !== 'swap') { ROOT.removeAttribute('data-anavo-dm-logo-wait'); return; }
    if (!D.body) return;
    all(HEADER_LOGO).forEach(function (el) {
      if (isDark && darkLogo) {
        if (el._anavoDm) return;
        var mobile = !!el.closest('.header-mobile-logo');
        var pick = mobile ? darkLogo.m : darkLogo.d;
        if (el.tagName === 'SOURCE') {
          el._anavoDm = { srcset: el.getAttribute('srcset') };
          el.setAttribute('srcset', /max-width/.test(el.getAttribute('media') || '') ? darkLogo.m.s : darkLogo.d.s);
          return;
        }
        el._anavoDm = { src: el.getAttribute('src'), srcset: el.getAttribute('srcset') };
        if (el._anavoDm.srcset !== null) el.setAttribute('srcset', pick.ss || pick.s);
        el.setAttribute('src', pick.s);
      } else if (el._anavoDm) {
        var o = el._anavoDm; el._anavoDm = null;
        Object.keys(o).forEach(function (k) { o[k] === null ? el.removeAttribute(k) : el.setAttribute(k, o[k]); });
      }
    });
    if (D.readyState !== 'loading') ROOT.removeAttribute('data-anavo-dm-logo-wait');
  }

  // ─────────────────────────────────────────────────────────────────
  // 10. TOGGLES
  // ─────────────────────────────────────────────────────────────────

  var SUN  = '<svg class="anavo-dm-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M2.5 12h2.4M19.1 12h2.4M5.3 18.7 7 17M17 7l1.7-1.7"/></svg>';
  var MOON = '<svg class="anavo-dm-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 14.8A8.5 8.5 0 0 1 9.2 3.8a8.5 8.5 0 1 0 11 11z"/></svg>';

  function toggleUI(forceStyle) {
    var st = forceStyle || CFG.style;
    if (st === 'switch') return '<span class="anavo-dm-ui" aria-hidden="true"><span class="anavo-dm-switch">' + SUN + MOON + '<i class="anavo-dm-knob"></i></span></span>';
    if (st === 'text')   return '<span class="anavo-dm-ui"><span class="anavo-dm-label"></span></span>';
    if (st === 'pill')   return '<span class="anavo-dm-ui anavo-dm-pill">' + SUN + MOON + '<span class="anavo-dm-label"></span></span>';
    return '<span class="anavo-dm-ui">' + SUN + MOON + '<span class="anavo-dm-label anavo-dm-sr"></span></span>';
  }
  function rowUI() {
    return '<span class="anavo-dm-label"></span><span class="anavo-dm-ui" aria-hidden="true"><span class="anavo-dm-switch">' + SUN + MOON + '<i class="anavo-dm-knob"></i></span></span>';
  }

  function makeButton(html, cls, kind) {
    var b = D.createElement('button');
    b.type = 'button';
    b.className = 'anavo-dm-btn ' + (cls || '');
    b.setAttribute(TOGGLE, kind || 'toggle');
    b.setAttribute(OURS, '');
    b.innerHTML = html;
    return b;
  }

  var converted = [];   // links we turned into toggles (to undo in the editor)

  /** Menu items named "Dark Mode" and #dark-mode links become toggles. */
  function convertLinks(root) {
    if (editing) return;
    all('a[href]', root || D).concat(root && root.tagName === 'A' ? [root] : []).forEach(function (a) {
      if (a._anavoDm || ours(a)) return;
      var href = a.getAttribute('href') || '';
      var hash = /#(dark-mode|light-mode|dark-mode-auto)$/i.exec(href);
      var isNav = a.matches(NAV_LINKS) && CFG.navLink &&
        ((hash && hash[1].toLowerCase() === 'dark-mode') ||
         a.textContent.replace(/\s+/g, ' ').trim().toLowerCase() === CFG.navLabel.toLowerCase());
      if (!isNav && !(hash && CFG.links)) return;

      a._anavoDm = { attrs: {}, kids: null };
      ['role', 'aria-pressed', 'aria-label', TOGGLE].forEach(function (k) { a._anavoDm.attrs[k] = a.getAttribute(k); });
      converted.push(a);
      if (pageOff) { a.setAttribute(TOGGLE, 'off'); return; }
      a.setAttribute('role', 'button');
      if (isNav) {
        var inMenu = a.matches('.header-menu-nav-item > a');
        a._anavoDm.kids = Array.prototype.slice.call(a.childNodes);
        a.textContent = '';
        a.insertAdjacentHTML('beforeend', inMenu ? '<div class="header-menu-nav-item-content anavo-dm-row">' + rowUI() + '</div>' : toggleUI());
        a.setAttribute(TOGGLE, inMenu ? 'row' : 'nav');
      } else {
        var h = hash[1].toLowerCase();
        a.setAttribute(TOGGLE, h === 'light-mode' ? 'light' : h === 'dark-mode-auto' ? 'auto' : 'toggle');
      }
    });
  }

  function unconvertLinks() {
    converted.forEach(function (a) {
      var o = a._anavoDm; if (!o) return;
      a._anavoDm = null;
      if (o.kids) { a.textContent = ''; o.kids.forEach(function (k) { a.appendChild(k); }); }
      Object.keys(o.attrs).forEach(function (k) { o.attrs[k] === null ? a.removeAttribute(k) : a.setAttribute(k, o.attrs[k]); });
    });
    converted = [];
  }

  function mountHeaderToggles() {
    if (editing || pageOff) return;
    var header = D.getElementById('header');
    if (!header) return;
    var navToggles = all('[' + TOGGLE + '="nav"],[' + TOGGLE + '="row"]:not([' + OURS + '])', header).length;

    if (CFG.headerIcon && (!navToggles || CFG.headerAlways)) {
      all('.header-display-desktop', header).forEach(function (bar) {
        if (bar.querySelector('.anavo-dm-hd')) return;
        var wrap = D.createElement('div');
        wrap.className = 'header-actions-action anavo-dm-hd';
        wrap.setAttribute(OURS, '');
        wrap.appendChild(makeButton(toggleUI(), '', 'toggle'));
        var actions = bar.querySelector('.header-actions'), burger = bar.querySelector('.header-burger');
        if (actions) actions.appendChild(wrap);
        else if (burger) burger.parentNode.insertBefore(wrap, burger);
        else bar.appendChild(wrap);
      });
      all('.header-display-mobile', header).forEach(function (bar) {
        if (bar.querySelector('.anavo-dm-hm')) return;
        var wrap = D.createElement('div');
        wrap.className = 'anavo-dm-hm';
        wrap.setAttribute(OURS, '');
        wrap.appendChild(makeButton(toggleUI(), '', 'toggle'));
        var burger = bar.querySelector('.header-burger');
        if (burger) burger.parentNode.insertBefore(wrap, burger); else bar.appendChild(wrap);
      });
    }

    // mobile menu row: switch + "Auto"
    if (CFG.menuRow && !all('[' + TOGGLE + '="row"]', header).length) {
      var list = header.querySelector('.header-menu-nav-folder[data-folder="root"] .header-menu-nav-wrapper') ||
                 header.querySelector('.header-menu-nav-folder[data-folder="root"] .header-menu-nav-folder-content') ||
                 header.querySelector('.header-menu-nav-list');
      if (list) {
        var row = D.createElement('div');
        row.className = 'container header-menu-nav-item anavo-dm-row';
        row.setAttribute(OURS, '');
        var a = D.createElement('a');
        a.href = '#dark-mode';
        a.setAttribute('role', 'button');
        a.setAttribute(TOGGLE, 'row');
        a.setAttribute(OURS, '');
        a.innerHTML = '<div class="header-menu-nav-item-content anavo-dm-row">' + rowUI() + '</div>';
        row.appendChild(a);
        var auto = makeButton('', 'anavo-dm-auto', 'auto');
        auto.textContent = CFG.labelAuto;
        auto.setAttribute('aria-label', CFG.labelAuto + ': ' + CFG.ariaAuto);
        row.appendChild(auto);
        list.appendChild(row);
      }
    }

    if (CFG.floating && D.body && !(floatBtn && floatBtn.isConnected)) {
      floatBtn = makeButton(toggleUI(), 'anavo-dm-float anavo-dm-c-' + CFG.corner, 'toggle');
      D.body.appendChild(floatBtn);
    }
    updateToggles();
    hideCollidingIcons();
  }

  /** A header icon that overlaps the site title or the nav is hidden rather than drawn on top. */
  function hideCollidingIcons() {
    all('.anavo-dm-hd,.anavo-dm-hm').forEach(function (wrap) {
      wrap.removeAttribute('data-anavo-dm-hide');
      var r = wrap.getBoundingClientRect(), hit = false;
      if (!r.width) return;
      var bar = wrap.closest('.header-display-desktop,.header-display-mobile') || D;
      all('.header-title,.header-nav-list,.header-burger', bar).forEach(function (o) {
        var q = o.getBoundingClientRect();
        if (q.width && r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) hit = true;
      });
      if (hit) wrap.setAttribute('data-anavo-dm-hide', '');
    });
  }

  /** Lift the floating button above cookie bars, sticky carts and other fixed things in its corner. */
  function liftFloating() {
    if (!floatBtn || !floatBtn.isConnected || !D.elementsFromPoint) return;
    floatBtn.style.setProperty('--anavo-dm-lift', '0px');
    var r = floatBtn.getBoundingClientRect(), bottom = CFG.corner.charAt(0) === 'b', lift = 0;
    [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]].forEach(function (pt) {
      D.elementsFromPoint(pt[0], pt[1]).forEach(function (el) {
        for (var n = el; n && n !== D.body && n !== ROOT; n = n.parentElement) {
          if (n === floatBtn) return;
          var pos = getComputedStyle(n).position;
          if (pos === 'fixed' || pos === 'sticky') {
            var q = n.getBoundingClientRect();
            lift = Math.max(lift, bottom ? r.bottom - q.top + 10 : q.bottom - r.top + 10);
            return;
          }
        }
      });
    });
    if (lift > 0) floatBtn.style.setProperty('--anavo-dm-lift', Math.min(lift, W.innerHeight / 2) + 'px');
    else floatBtn.style.removeProperty('--anavo-dm-lift');
  }

  function updateToggles() {
    var aria = isDark ? CFG.ariaLight : CFG.ariaDark;
    var label = isDark ? CFG.labelLight : CFG.labelDark;
    all('[' + TOGGLE + ']').forEach(function (t) {
      var kind = t.getAttribute(TOGGLE);
      if (kind === 'off') return;
      if (kind === 'light') t.setAttribute('aria-pressed', String(choice === 'light'));
      else if (kind === 'auto') {
        t.setAttribute('aria-pressed', String(!choice));
        if (t.classList.contains('anavo-dm-auto')) t.hidden = !choice;   // "Auto" only shows after a manual choice
      }
      else t.setAttribute('aria-pressed', String(isDark));
      if (kind === 'toggle' || kind === 'nav') t.setAttribute('aria-label', aria);
      all('.anavo-dm-label', t).forEach(function (l) {
        var text = kind === 'row' ? CFG.labelDark : label;
        if (l.textContent !== text) l.textContent = text;
      });
    });
  }

  function setChoice(next, animate) {
    choice = next === 'auto' ? null : next;
    writeChoice(choice);
    applyMode(animate);
    if (CFG.analytics) {
      var mode = next === 'auto' ? 'auto' : next;
      try { if (Array.isArray(W.dataLayer)) W.dataLayer.push({ event: 'dark_mode_toggle', mode: mode }); } catch (e) {}
      try { if (typeof W.gtag === 'function') W.gtag('event', 'dark_mode_toggle', { mode: mode }); } catch (e) {}
    }
  }

  function activate(t) {
    var kind = t.getAttribute(TOGGLE);
    if (kind === 'off') return;
    setChoice(kind === 'light' ? 'light' : kind === 'auto' ? 'auto' : (isDark ? 'light' : 'dark'), true);
  }

  // ─────────────────────────────────────────────────────────────────
  // 11. SQUARESPACE EDITOR
  // ─────────────────────────────────────────────────────────────────

  function inEditor() {
    var b = D.body;
    return !!b && (b.classList.contains('sqs-edit-mode-active') || b.classList.contains('sqs-site-styles-active'));
  }

  function checkEditor() {
    var now = inEditor();
    if (now === editing) return;
    editing = now;
    if (editing) {
      unconvertLinks();
      all('[' + OURS + ']').forEach(function (el) { if (el !== styleEl && el.tagName !== 'META') el.remove(); });
      floatBtn = null;
      applyMode(false);                 // editing forces light: you design the real page
    } else {
      measured = measurePalette() || measured;
      buildMap();
      applyMode(false);
      convertLinks(D.body);
      mountHeaderToggles();
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // 12. OBSERVERS + EVENTS
  // ─────────────────────────────────────────────────────────────────

  var observer = new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var rec = records[i], el = rec.target;
      if (rec.type === 'attributes') {
        if (rec.attributeName === 'class') { if (el === D.body) checkEditor(); continue; }
        if (isDark && !editing && !printing && el !== ROOT && !ours(el)) onExternalThemeChange(el);
        continue;
      }
      for (var j = 0; j < rec.addedNodes.length; j++) {
        var n = rec.addedNodes[j];
        if (n.nodeType !== 1 || ours(n)) continue;
        if (isDark) {
          if (n.hasAttribute(THEME)) darken(n);
          if (n.firstElementChild) all('[' + THEME + ']', n).forEach(darken);
          if (darkLogo && (n.matches(HEADER_LOGO) || n.firstElementChild)) swapLogos();
        }
        if (n.id === 'anavo-dark-logo' || n.id === 'dark-logo' || (n.closest && n.closest('#anavo-dark-logo,#dark-logo'))) { readDarkLogoSource(); swapLogos(); }
        if (domReady) { convertLinks(n); scheduleMount(); }
      }
    }
  });

  var domReady = false, mountQueued = false;
  function scheduleMount() {
    if (mountQueued) return;
    mountQueued = true;
    Promise.resolve().then(function () { mountQueued = false; if (domReady && !editing) mountHeaderToggles(); });
  }

  function observe() {
    observer.disconnect();
    observer.observe(ROOT, { childList: true, subtree: true, attributes: true, attributeFilter: [THEME, 'class'] });
  }

  D.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[' + TOGGLE + ']');
    if (!t || editing) return;
    e.preventDefault();
    e.stopPropagation();
    activate(t);
  }, true);

  D.addEventListener('keydown', function (e) {
    if (editing) return;
    var t = e.target && e.target.closest && e.target.closest('a[' + TOGGLE + ']');
    if (t && (e.key === ' ' || e.key === 'Spacebar')) { e.preventDefault(); e.stopPropagation(); activate(t); return; }
    if (CFG.keyboard && !pageOff && e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'Key' + CFG.key.toUpperCase()) {
      var tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      e.preventDefault();
      setChoice(isDark ? 'light' : 'dark', true);
    }
  }, true);

  if (deviceMQ && deviceMQ.addEventListener) {
    deviceMQ.addEventListener('change', function () { if (!choice && !CFG.schedule && !editing) applyMode(true); });
  }
  if (CFG.schedule) {
    setInterval(function () { if (!choice && !editing && wantDark() !== isDark) applyMode(true); }, 60000);
  }
  var printing = false;
  W.addEventListener('beforeprint', function () { if (isDark) { printing = true; ROOT.setAttribute(STATE, 'light'); all('[' + ORIG + ']').forEach(function (el) { el.setAttribute(THEME, el.getAttribute(ORIG)); }); ROOT.removeAttribute(THEME); } });
  W.addEventListener('afterprint', function () { if (printing) { printing = false; applyMode(false); } });
  var resizeTimer = 0;
  W.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (!editing) { hideCollidingIcons(); liftFloating(); } }, 150);
  });

  // ─────────────────────────────────────────────────────────────────
  // 13. INIT
  // ─────────────────────────────────────────────────────────────────

  // #dark-mode / #light-mode / #dark-mode-auto in the address bar set the choice
  (function () {
    var m = /^#(dark-mode|light-mode|dark-mode-auto)$/i.exec(W.location.hash || '');
    if (!m) return;
    var h = m[1].toLowerCase();
    choice = h === 'dark-mode' ? 'dark' : h === 'light-mode' ? 'light' : null;
    writeChoice(choice);
    try { history.replaceState(history.state, '', W.location.pathname + W.location.search); } catch (e) {}
  })();

  // Early pass (header injection): decide the mode before the page paints.
  measured = measurePalette();
  buildMap();
  injectStyles();
  if (CFG.mode === 'flip' && measured) styleEl.textContent += flipCSS();
  if (CFG.logo === 'swap' && darkLogo && wantDark()) ROOT.setAttribute('data-anavo-dm-logo-wait', '');
  applyMode(false);
  observe();

  onReady(function () {
    domReady = true;
    editing = inEditor();
    if (!measured) { measured = measurePalette(); if (measured) { buildMap(); if (CFG.mode === 'flip') styleEl.textContent += flipCSS(); } }
    readDarkLogoSource();
    if (!editing) {
      applyMode(false);
      convertLinks(D.body);
      mountHeaderToggles();
      [1200, 3500, 8000].forEach(function (ms) { setTimeout(function () { if (!editing) { hideCollidingIcons(); liftFloating(); } }, ms); });
    } else {
      applyMode(false);
    }
    ROOT.removeAttribute('data-anavo-dm-logo-wait');
    checkLicense();
  });

  // Fonts and late stylesheets can change the palette: measure once more after load.
  W.addEventListener('load', function () {
    var before = JSON.stringify(palette);
    if (measurePalette()) {
      measured = true;
      if (JSON.stringify(palette) !== before) { buildMap(); if (!editing) applyMode(false); }
    }
    liftFloating();
  });

  // ─────────────────────────────────────────────────────────────────
  // 14. PUBLIC API
  // ─────────────────────────────────────────────────────────────────

  W.AnavoDarkMode = {
    version: VERSION,
    set: function (mode) { if (/^(dark|light|auto)$/.test(mode)) setChoice(mode, true); },
    toggle: function () { setChoice(isDark ? 'light' : 'dark', true); },
    refresh: function () {
      if (editing) return;
      measured = measurePalette() || measured;
      buildMap();
      applyMode(false);
      convertLinks(D.body);
      mountHeaderToggles();
    },
    status: function () {
      return {
        version: VERSION,
        mode: isDark ? 'dark' : 'light',
        choice: choice || 'auto',
        buildMode: CFG.mode,
        map: JSON.parse(JSON.stringify(themeMap)),
        defaultTheme: defaultTheme,
        measured: measured,
        themed: all('[' + ORIG + ']').length,
        kept: all('[' + KEPT + ']').length,
        toggles: all('[' + TOGGLE + ']').filter(function (t) { return t.getAttribute(TOGGLE) !== 'off'; }).length,
        editing: editing,
        off: pageOff,
        darkLogo: !!darkLogo
      };
    }
  };

})();
