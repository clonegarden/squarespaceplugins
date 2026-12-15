# Dark Mode Toggle — v2.0.0

Real dark mode for Squarespace 7.1. Instead of painting the page black, the plugin moves every section and the
header to a dark colour theme **from the site's own palette**, so headings, buttons, forms and links keep their
contrast. The visitor's choice is remembered, the device setting is followed by default, and the switch can live
in the header, in a menu item, in the mobile menu, in any link or in a floating button.

## Install

Code Injection → **HEADER** (no flash of light mode on load):

```html
<script src="https://cdn.jsdelivr.net/gh/clonegarden/squarespaceplugins@latest/dark-mode-toggle/dark-mode-toggle.min.js?style=icon"></script>
```

Footer works too, with a short flash of the light page on load.

## Parameters

Encode `#` as `%23` in colours. Booleans accept `true` / `false`.

### How dark mode is built

| Parameter | Values | Default | What it does |
|---|---|---|---|
| `mode` | `auto` `simple` `custom` `flip` `colors` | `auto` | `auto` measures the site's themes and picks the closest readable dark theme for each section. `simple` sends every light section to `darkTheme`. `custom` uses `map`. `flip` inverts the palette (white↔black, light accent↔dark accent). `colors` is the v1 behaviour (plain body colours). |
| | | | ⚠️ `flip` swaps the palette colours (Design → Colors → Palette). Themes edited with custom colours outside the palette are not affected, so on those sites use `auto`. |
| `darkTheme` | `black` `black-bold` `dark` `dark-bold` | `black` | Target for `simple`. |
| `map` | `white:black,light:dark-bold,bright:keep` | — | Target per theme for `custom`. `keep` leaves that theme alone. Themes not listed fall back to `auto`. |

### When it is dark

| Parameter | Default | What it does |
|---|---|---|
| `default` | `auto` | `auto` follows the device, or `light` / `dark`. |
| `remember` | `true` | Keep the visitor's choice across visits (`false` = this tab only). |
| `schedule` | `false` | Dark between `darkFrom` and `darkUntil` (visitor's clock) when they have not chosen. |
| `darkFrom` / `darkUntil` | `19:00` / `07:00` | Schedule window. |
| `off` | — | Pages without dark mode, comma separated. `*` = prefix: `/shop*,/legal`. |

### Where the toggle appears

| Parameter | Default | What it does |
|---|---|---|
| `headerIcon` | `true` | Icon in the header, desktop and mobile. Hidden automatically if it would overlap the logo or the menu. |
| `headerIconAlways` | `false` | Keep the header icon even when a menu item is already a toggle. |
| `navLink` | `true` | A menu item with the text `navLabel` (or linking to `#dark-mode`) becomes the toggle. |
| `navLabel` | `Dark Mode` | Text of that menu item. |
| `links` | `true` | Any link to `#dark-mode`, `#light-mode` or `#dark-mode-auto` (buttons, text links) acts as a toggle. |
| `menuRow` | `true` | Switch + "Auto" row at the bottom of the mobile menu. "Auto" appears after a manual choice. |
| `floating` | `false` | Floating button. It lifts itself above cookie bars and sticky carts in its corner. |
| `corner` | `br` | `br` `bl` `tr` `tl`. |
| `offset` | `20` | Distance from the corner, px. |
| `keyboard` | `false` | Alt + Shift + `key` toggles (ignored while typing in a field). |
| `key` | `d` | Shortcut letter. |

### How the toggle looks

| Parameter | Default | What it does |
|---|---|---|
| `style` | `icon` | `icon` (sun/moon), `switch`, `text`, `pill` (icon + label). |
| `size` | `m` | `s` `m` `l`. |
| `toggleColors` | `site` | `site` inherits the header colour, `own` uses `btnBg` / `btnText`. |
| `btnBg` / `btnText` | `#1a1a1a` / `#ffffff` | Own colours. |
| `textOnMobile` | `true` | Show the pill label on phones. |
| `labelDark` `labelLight` `labelAuto` | `Dark mode` `Light mode` `Auto` | Visible labels. |
| `ariaDark` `ariaLight` `ariaAuto` | `Switch to dark mode` … | Screen-reader labels. |

### Details

| Parameter | Default | What it does |
|---|---|---|
| `logo` | `swap` | `swap`: add `<div id="anavo-dark-logo"><img src="LOGO-DARK.png"><img src="LOGO-DARK-MOBILE.png"></div>` anywhere (Code Injection is fine). It stays hidden and replaces the header logo in dark mode (second image optional, for mobile). `invert`: filter the logo. `none`. |
| `dimImages` / `dimStrength` | `false` / `15` | Dim photos by 0–60 % in dark mode. |
| `keepPrefix` | `keep` | Sections whose anchor id starts with this keep their colours. Or put `data-anavo-dm-keep` on any element inside the section (a code block with `<span data-anavo-dm-keep></span>`). |
| `navLight` / `navDark` | — | Force the header link, icon and burger colour per mode. Use it when the theme's Custom CSS hard-codes a nav colour with `!important`. |
| `transition` | `true` | Animate the switch (off for visitors with reduced motion). |
| `themeColor` | `true` | Update `<meta name="theme-color">` (browser bar on phones). |
| `analytics` | `true` | Send `dark_mode_toggle` with `mode` to `dataLayer` / `gtag`. |

**Images per mode:** an image whose alt text starts with `dark:` only shows in dark mode; `light:` only in light mode.

**Editor:** while you edit the site in Squarespace the page stays light and every toggle is removed, so you design
the real page. It comes back when you leave the editor.

**Print:** printing always uses the light page.

## v1 snippets

If the snippet has any of `position`, `lightBg`, `darkBg`, `lightText`, `darkText` and no `mode`, v2 behaves
like v1: floating button in `position`, body colours from those parameters, `size` in px. The v1 stored choice
(`anavo-theme`) is read once, and `body[data-anavo-dark]` is still set in dark mode for CSS written against v1.

## JS API

```js
AnavoDarkMode.set('dark');      // 'dark' | 'light' | 'auto'
AnavoDarkMode.toggle();
AnavoDarkMode.status();         // { mode, choice, map, themed, toggles, ... }
AnavoDarkMode.refresh();        // re-measure and re-mount after you change the page
document.addEventListener('anavo:darkmode', e => console.log(e.detail.mode));
```

## Hooks for your own CSS

`html[data-anavo-dm-state="dark"]` / `="light"` / `="off"` on the root element.
