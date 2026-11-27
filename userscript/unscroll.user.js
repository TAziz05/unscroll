// ==UserScript==
// @name         Unscroll
// @description  Stop doomscrolling: Feed Fence sliders, Scroll Odometer, scroll budget and speed bump. Made by TAziz322 · Coded with Claude (Opus 5.5) by Anthropic
// @version      0.3.1
// @match        *://*.youtube.com/*
// @match        *://*.instagram.com/*
// @match        *://*.tiktok.com/*
// @match        *://*.x.com/*
// @match        *://*.twitter.com/*
// @match        *://*.reddit.com/*
// @match        *://*.facebook.com/*
// @exclude-match *://music.youtube.com/*
// @run-at       document-start
// @inject-into  content
// @grant        GM.getValue
// @grant        GM.setValue
// ==/UserScript==

(() => {
function UF_start() {

// ---------- storage shim: makes the extension code run as a userscript ----------
// Uses the Userscripts app's storage (shared across all sites). Falls back to this site's localStorage.
const chrome = (() => {
  const hasGM = typeof GM !== 'undefined' && GM && typeof GM.getValue === 'function' && typeof GM.setValue === 'function';
  const listeners = [];
  async function read(key) {
    try {
      const raw = hasGM ? await GM.getValue('uf:' + key) : localStorage.getItem('uf:' + key);
      return raw == null ? undefined : JSON.parse(raw);
    } catch (e) { return undefined; }
  }
  async function write(key, val) {
    const raw = JSON.stringify(val);
    try { if (hasGM) await GM.setValue('uf:' + key, raw); else localStorage.setItem('uf:' + key, raw); } catch (e) {}
  }
  function area(name) {
    return {
      async get(key) { const v = await read(name + ':' + key); return v === undefined ? {} : { [key]: v }; },
      async set(obj) {
        const changes = {};
        for (const [k, v] of Object.entries(obj)) { await write(name + ':' + k, v); changes[k] = { newValue: v }; }
        listeners.forEach(fn => { try { fn(changes, name); } catch (e) {} });
      }
    };
  }
  return {
    storage: { sync: area('sync'), local: area('local'), onChanged: { addListener: fn => listeners.push(fn) } },
    runtime: { getURL: p => p }
  };
})();

const UF_CSS = "/* ================= Feed Fence: YouTube (desktop ytd-* and mobile web ytm-*) =================\n   Level classes stack: level 4 adds uf-yt-l2, uf-yt-l3 and uf-yt-l4 to <html>.\n   Never hidden at any level: the playlist panel, playlist pages, the player itself.        */\n\n/* L2: Shorts */\n.uf-yt-l2 ytd-reel-shelf-renderer,\n.uf-yt-l2 ytd-rich-shelf-renderer[is-shorts],\n.uf-yt-l2 ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),\n.uf-yt-l2 ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model),\n.uf-yt-l2 ytd-rich-item-renderer:has(a[href^=\"/shorts/\"]),\n.uf-yt-l2 ytd-video-renderer:has(a[href^=\"/shorts/\"]),\n.uf-yt-l2 grid-shelf-view-model:has(ytm-shorts-lockup-view-model),\n.uf-yt-l2 ytd-guide-entry-renderer:has(a[title=\"Shorts\"]),\n.uf-yt-l2 ytd-mini-guide-entry-renderer[aria-label=\"Shorts\"],\n.uf-yt-l2 yt-tab-shape[tab-title=\"Shorts\"],\n.uf-yt-l2 ytm-reel-shelf-renderer,\n.uf-yt-l2 ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model),\n.uf-yt-l2 ytm-rich-section-renderer:has(ytm-reel-shelf-renderer),\n.uf-yt-l2 ytm-rich-item-renderer:has(a[href^=\"/shorts/\"]),\n.uf-yt-l2 ytm-video-with-context-renderer:has(a[href^=\"/shorts/\"]),\n.uf-yt-l2 ytm-pivot-bar-item-renderer:has(.pivot-shorts) {\n  display: none !important;\n}\n\n/* L3: suggested videos next to / under the player, end-screen cards, Explore & Trending */\n.uf-yt-l3 ytd-watch-flexy #related,\n.uf-yt-l3 ytd-watch-next-secondary-results-renderer,\n.uf-yt-l3 .ytp-endscreen-content,\n.uf-yt-l3 .ytp-ce-element,\n.uf-yt-l3 .ytp-fullscreen-grid,\n.uf-yt-l3 ytd-guide-section-renderer:has(a[href=\"/feed/trending\"]),\n.uf-yt-l3 ytm-item-section-renderer[section-identifier=\"related-items\"],\nhtml[data-uf-page=\"watch\"].uf-yt-l3 ytm-single-column-watch-next-results-renderer ytm-video-with-context-renderer,\nhtml[data-uf-page=\"watch\"].uf-yt-l3 ytm-single-column-watch-next-results-renderer ytm-compact-video-renderer {\n  display: none !important;\n}\n\n/* L4: home feed (a small panel with links to playlists is shown instead) */\nhtml[data-uf-page=\"home\"].uf-yt-l4 ytd-browse[page-subtype=\"home\"] #contents,\nhtml[data-uf-page=\"home\"].uf-yt-l4 ytd-browse[page-subtype=\"home\"] #header,\nhtml[data-uf-page=\"home\"].uf-yt-l4 ytm-browse ytm-rich-grid-renderer,\nhtml[data-uf-page=\"home\"].uf-yt-l4 ytm-feed-filter-chip-bar-renderer {\n  display: none !important;\n}\n\n/* L5: also subscriptions feed and comments */\nhtml[data-uf-page=\"subs\"].uf-yt-l5 ytd-browse[page-subtype=\"subscriptions\"] #contents,\nhtml[data-uf-page=\"subs\"].uf-yt-l5 ytm-browse ytm-rich-grid-renderer,\nhtml[data-uf-page=\"subs\"].uf-yt-l5 ytm-browse ytm-section-list-renderer,\n.uf-yt-l5 ytd-watch-flexy #comments,\n.uf-yt-l5 ytm-comments-entry-point-header-renderer,\n.uf-yt-l5 ytd-guide-entry-renderer:has(a[href=\"/feed/subscriptions\"]),\n.uf-yt-l5 ytd-mini-guide-entry-renderer:has(a[href=\"/feed/subscriptions\"]) {\n  display: none !important;\n}\n\n/* Note: no rule above targets ytd-playlist-panel-renderer / ytm-playlist-panel-renderer,\n   so the playlist queue next to a playing video always stays. */\n\n/* ================= Feed Fence: Instagram (web) ================= */\n.uf-ig-l2 a[href=\"/reels/\"],\n.uf-ig-l2 a[href^=\"/reels/\"] {\n  display: none !important;\n}\n.uf-ig-l3 a[href=\"/explore/\"],\n.uf-ig-l3 [data-uf-hidden=\"1\"] {\n  display: none !important;\n}\nhtml[data-uf-page=\"home\"].uf-ig-l4 main[role=\"main\"] article,\nhtml[data-uf-page=\"home\"].uf-ig-l4 main[role=\"main\"] [data-uf-hidden] {\n  display: none !important;\n}\n\n/* ================= Feed Fence: TikTok (web) ================= */\n.uf-tt-l2 a[href=\"/foryou\"], .uf-tt-l2 a[href^=\"/foryou?\"],\n.uf-tt-l2 [data-e2e=\"nav-foryou\"] {\n  display: none !important;\n}\n.uf-tt-l3 a[href=\"/explore\"], .uf-tt-l3 a[href^=\"/live\"],\n.uf-tt-l3 [data-e2e=\"nav-explore\"], .uf-tt-l3 [data-e2e=\"nav-live\"] {\n  display: none !important;\n}\n.uf-tt-l2 [data-uf-hidden=\"tt2\"],\n.uf-tt-l3 [data-uf-hidden=\"tt3\"],\n.uf-tt-l3 a[href*=\"/explore\"], .uf-tt-l3 a[href*=\"/live\"],\n.uf-tt-l3 [data-e2e*=\"explore\"], .uf-tt-l3 [data-e2e*=\"live-tab\"] {\n  display: none !important;\n}\n\n/* ================= Feed Fence: X / Twitter ================= */\n.uf-x-l2 [data-uf-hidden=\"tab\"] {\n  display: none !important;\n}\n.uf-x-l3 [data-uf-hidden=\"1\"],\n.uf-x-l3 [data-testid=\"sidebarColumn\"] [aria-label=\"Timeline: Trending now\"],\n.uf-x-l3 [data-testid=\"sidebarColumn\"] aside,\n.uf-x-l3 a[href=\"/explore\"][role=\"link\"][data-testid=\"AppTabBar_Explore_Link\"],\nhtml[data-uf-page=\"home\"].uf-x-l3 [data-testid=\"cellInnerDiv\"]:has([data-testid=\"UserCell\"]),\nhtml[data-uf-page=\"explore\"].uf-x-l3 [data-testid=\"primaryColumn\"] [aria-label^=\"Timeline:\"] {\n  display: none !important;\n}\nhtml[data-uf-page=\"home\"].uf-x-l4 [data-testid=\"primaryColumn\"] [aria-label^=\"Timeline:\"] {\n  display: none !important;\n}\n\n/* ================= Feed Fence: Reddit ================= */\n.uf-rd-l2 a[href=\"/r/popular/\"], .uf-rd-l2 a[href=\"/r/popular\"],\n.uf-rd-l2 a[href=\"/r/all/\"], .uf-rd-l2 a[href=\"/r/all\"] {\n  display: none !important;\n}\n.uf-rd-l3 shreddit-post[recommendation-source],\n.uf-rd-l3 a[href=\"/explore/\"], .uf-rd-l3 a[href=\"/explore\"],\n.uf-rd-l3 [data-uf-hidden=\"1\"] {\n  display: none !important;\n}\nhtml[data-uf-page=\"home\"].uf-rd-l4 shreddit-feed,\nhtml[data-uf-page=\"home\"].uf-rd-l4 shreddit-post,\nhtml[data-uf-page=\"home\"].uf-rd-l4 [data-testid=\"post-container\"] {\n  display: none !important;\n}\n\n/* ================= Feed Fence: Facebook ================= */\n.uf-fb-l2 [aria-label=\"Stories\"],\n.uf-fb-l2 [aria-label=\"Reels\"],\n.uf-fb-l2 a[href^=\"/reel/?s=\"],\n.uf-fb-l2 a[href=\"/watch/\"], .uf-fb-l2 a[href$=\"facebook.com/watch/\"],\n.uf-fb-l2 [aria-label=\"Video\"][role=\"link\"] {\n  display: none !important;\n}\n.uf-fb-l3 [data-uf-hidden=\"1\"] {\n  display: none !important;\n}\nhtml[data-uf-page=\"home\"].uf-fb-l4 [role=\"feed\"],\nhtml[data-uf-page=\"home\"].uf-fb-l4 [aria-label=\"Stories\"] {\n  display: none !important;\n}\n\n/* ================= Shared look ================= */\n#uf-panel, #uf-odo, #uf-budget, #uf-bump {\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif !important;\n  box-sizing: border-box;\n}\n#uf-panel *, #uf-budget *, #uf-bump * { box-sizing: border-box; }\n\n#uf-panel {\n  position: fixed; left: 50%; top: 32%; transform: translateX(-50%);\n  z-index: 2147483000; width: min(360px, 90vw);\n  background: #222840; color: #fff; border-radius: 18px; padding: 20px;\n  text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.35);\n}\n#uf-panel .uf-title { font-size: 20px; font-weight: 700; margin-bottom: 4px; }\n#uf-panel .uf-sub { font-size: 14px; opacity: .8; margin-bottom: 14px; }\n#uf-panel .uf-links { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }\n#uf-panel.uf-block {\n  inset: 0; top: 0; left: 0; transform: none; width: 100%; height: 100%; border-radius: 0;\n  display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 30px 24px;\n  background: #161a2c; z-index: 2147483400;\n}\n#uf-panel.uf-block .uf-sub { max-width: 320px; }\n#uf-panel .uf-search { display: flex; gap: 8px; width: min(340px, 90%); margin: 4px auto 0; }\n#uf-panel .uf-search input {\n  flex: 1; min-width: 0; padding: 11px 12px; border-radius: 12px; border: 1.5px solid rgba(255,255,255,.2);\n  background: rgba(255,255,255,.06); color: #fff; font: inherit; font-size: 16px; outline: none;\n}\n#uf-panel .uf-search button {\n  padding: 0 14px; border-radius: 12px; border: 0; background: #ffc457; color: #222840; font: inherit; font-weight: 700;\n}\n#uf-panel .uf-search + .uf-links { margin-top: 14px; }\n#uf-panel .uf-links a {\n  background: #ffc457; color: #222840 !important; text-decoration: none !important;\n  font-weight: 600; font-size: 14px; padding: 9px 14px; border-radius: 999px;\n}\n\n#uf-odo {\n  position: fixed; left: 12px; bottom: 76px; z-index: 2147483000;\n  background: rgba(34,40,64,.92); color: #ffc457; font-size: 12px; font-weight: 600;\n  padding: 6px 10px; border-radius: 999px; cursor: pointer; user-select: none;\n  box-shadow: 0 2px 10px rgba(0,0,0,.25);\n}\n\n#uf-budget, #uf-bump {\n  position: fixed; inset: 0; z-index: 2147483600;\n  display: flex; align-items: center; justify-content: center;\n  background: rgba(15,18,32,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);\n}\n#uf-bump { background: rgba(15,18,32,.94); }\n#uf-budget .uf-card, #uf-bump .uf-card {\n  width: min(380px, 90vw); background: #222840; color: #fff; border-radius: 22px;\n  padding: 26px 22px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,.4);\n}\n#uf-budget .uf-big { font-size: 44px; }\n#uf-budget .uf-title, #uf-bump .uf-title { font-size: 22px; font-weight: 700; margin: 6px 0; }\n#uf-budget .uf-sub, #uf-bump .uf-sub { font-size: 14px; opacity: .8; line-height: 1.4; }\n#uf-budget .uf-buttons, #uf-bump .uf-buttons { display: flex; gap: 10px; margin-top: 18px; }\n#uf-budget button, #uf-bump button {\n  flex: 1; font: inherit; font-size: 15px; font-weight: 600; padding: 12px; border-radius: 12px;\n  border: 1.5px solid rgba(255,255,255,.25); background: transparent; color: #fff; cursor: pointer;\n}\n#uf-budget button.uf-primary, #uf-bump button.uf-primary { background: #ffc457; color: #222840; border-color: #ffc457; }\n#uf-bump button:disabled { opacity: .35; cursor: default; }\n#uf-bump .uf-why {\n  width: 100%; margin-top: 14px; padding: 11px 12px; border-radius: 10px; font: inherit; font-size: 15px;\n  border: 1.5px solid rgba(255,255,255,.2); background: rgba(255,255,255,.06); color: #fff; outline: none;\n}\n#uf-bump .uf-breath {\n  width: 110px; height: 110px; margin: 0 auto 10px; border-radius: 50%;\n  background: radial-gradient(circle, #ffc457 0%, #ff963c 100%);\n  display: flex; align-items: center; justify-content: center;\n  animation: uf-breathe 8s ease-in-out infinite;\n}\n#uf-bump .uf-count { font-size: 34px; font-weight: 800; color: #222840; }\n@keyframes uf-breathe { 0%, 100% { transform: scale(.72); } 50% { transform: scale(1); } }\n\n#uf-gear { position: fixed; right: 12px; bottom: 76px; z-index: 2147483000; width: 38px; height: 38px;\n  border-radius: 50%; border: 0; background: rgba(34,40,64,.92); color: #ffc457; font-size: 19px; line-height: 38px;\n  text-align: center; cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.3); padding: 0; }\n#uf-settings { position: fixed; inset: 0; z-index: 2147483500; background: rgba(10,12,22,.6);\n  display: flex; align-items: flex-start; justify-content: center; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 24px 10px; }\n#uf-done { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center;\n  background: #161a2c; font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif !important; }\n#uf-done .uf-card { width: min(380px, 90vw); background: #222840; color: #fff; border-radius: 22px; padding: 28px 22px; text-align: center; }\n#uf-done .uf-title { font-size: 22px; font-weight: 700; margin: 6px 0; }\n#uf-done .uf-sub { font-size: 14px; color: #a5abc6; }\n#uf-done .uf-num { color: #ffc457; font-size: 26px; font-weight: 800; margin-top: 16px; }\n";
(function addCss() {
  const s = document.createElement('style'); s.id = 'uf-style'; s.textContent = UF_CSS;
  (document.head || document.documentElement).appendChild(s);
})();

// Shared settings and helpers for the popup, content script and "done" page.
(() => {
  const DEFAULTS = {
    features: { fence: true, odometer: true, budget: false, speedbump: false },
    levels: { youtube: 2, instagram: 2, tiktok: 2, x: 2, reddit: 2, facebook: 2 },
    budgetScreens: 50,
    speedbumpSeconds: 10,
    speedbumpCooldownMin: 15,
    sites: { youtube: true, instagram: true, tiktok: true, x: true, reddit: true, facebook: true }
  };

  const SITES = {
    youtube: { label: 'YouTube', hosts: ['youtube.com'] },
    instagram: { label: 'Instagram', hosts: ['instagram.com'] },
    tiktok: { label: 'TikTok', hosts: ['tiktok.com'] },
    x: { label: 'X / Twitter', hosts: ['x.com', 'twitter.com'] },
    reddit: { label: 'Reddit', hosts: ['reddit.com'] },
    facebook: { label: 'Facebook', hosts: ['facebook.com'] }
  };

  // Feed Fence levels. Each level blocks everything the levels below it block.
  const LEVELS = {
    youtube: [
      'Off',
      'Shorts hidden',
      '+ Suggested videos (sidebar & end screens)',
      '+ Home feed',
      'Search + your playlists only'
    ],
    instagram: [
      'Off',
      'Reels hidden',
      '+ Explore & "Suggested for you"',
      '+ Home feed (DMs & search stay)',
      'Messages only'
    ],
    tiktok: [
      'Off',
      'For You feed covered',
      '+ Explore & LIVE',
      '+ Following feed (search & shared videos still work)'
    ],
    x: [
      'Off',
      '"For you" tab hidden (Following only)',
      '+ Trends, Explore & "Who to follow"',
      '+ Home timeline (DMs & search stay)'
    ],
    reddit: [
      'Off',
      'Popular & All hidden',
      '+ Recommended posts & Explore',
      '+ Home feed (your subreddits stay)'
    ],
    facebook: [
      'Off',
      'Reels, Stories & Video tab hidden',
      '+ "Suggested for you" & "People you may know"',
      '+ News feed (Messenger & Marketplace stay)'
    ]
  };

  const LANDMARKS = [
    ['football field', 91.44],
    ['Statue of Liberty', 93],
    ['Eiffel Tower', 330],
    ['Empire State Building', 443],
    ['Burj Khalifa', 828],
    ['mile', 1609],
    ['Golden Gate Bridge', 2737],
    ['Mount Everest', 8849]
  ];

  function siteFromHost(host) {
    host = host.toLowerCase();
    if (host === 'music.youtube.com') return null;
    for (const [key, s] of Object.entries(SITES)) {
      if (s.hosts.some(h => host === h || host.endsWith('.' + h))) return key;
    }
    return null;
  }

  async function getSettings() {
    const stored = await chrome.storage.sync.get('settings');
    const s = stored.settings || {};
    return {
      ...DEFAULTS,
      ...s,
      features: { ...DEFAULTS.features, ...(s.features || {}) },
      levels: { ...DEFAULTS.levels, ...(s.levels || {}) },
      sites: { ...DEFAULTS.sites, ...(s.sites || {}) }
    };
  }

  function saveSettings(settings) {
    return chrome.storage.sync.set({ settings });
  }

  function todayKey() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `odo-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  async function todayMeters() {
    const key = todayKey();
    const got = await chrome.storage.local.get(key);
    const bySite = got[key] || {};
    const total = Object.values(bySite).reduce((a, b) => a + b, 0);
    return { total, bySite };
  }

  function formatMeters(m) {
    const ft = Math.round(m * 3.28084);
    if (m >= 1000) return `${(m / 1000).toFixed(2)} km (${(m / 1609).toFixed(2)} mi)`;
    return `${Math.round(m)} m (${ft.toLocaleString()} ft)`;
  }

  function compare(m) {
    if (m < 1) return 'Barely scrolled. Nice.';
    let best = null;
    for (const lm of LANDMARKS) if (m >= lm[1]) best = lm;
    if (!best) return `About ${Math.round((m / 91.44) * 100)}% of a football field.`;
    const x = m / best[1];
    const article = best[0] === 'mile' ? 'a' : 'the';
    if (x < 1.15) return `About the size of ${article} ${best[0]}.`;
    return `${x.toFixed(1)}× ${article} ${best[0]}.`;
  }

  globalThis.UF = { DEFAULTS, SITES, LEVELS, siteFromHost, getSettings, saveSettings, todayKey, todayMeters, formatMeters, compare };
})();


// ---------- userscript-only UI: settings button + panel, and the "done" screen ----------
const UF_PANEL_CSS = ":host { --bg: #161a2c; --card: #222840; --gold: #ffc457; --orange: #ff963c; --text: #f3f4fa; --dim: #a5abc6; }\n* { box-sizing: border-box; }\n.wrap {\n  margin: 0; width: 340px; min-width: 300px; background: var(--bg); color: var(--text);\n  font: 14px/1.4 -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif; padding: 14px;\n}\n@media (max-width: 500px) { .wrap { width: 100%; } }\nheader { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }\nh1 { font-size: 18px; margin: 0; }\n.tag { margin: 0; color: var(--dim); font-size: 12px; }\nsection { background: var(--card); border-radius: 14px; padding: 12px; margin-bottom: 10px; }\nh2 { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: var(--dim); margin: 0 0 8px; }\n\n.odo { text-align: center; }\n.odo-num { font-size: 24px; font-weight: 800; color: var(--gold); }\n.odo-cmp { color: var(--dim); font-size: 12px; }\n\n.feat { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-top: 1px solid rgba(255,255,255,.06); }\n.feat:first-child { border-top: 0; }\n.feat .txt { flex: 1; }\n.feat .name { font-weight: 600; }\n.feat .desc { color: var(--dim); font-size: 12px; }\n\n.switch { position: relative; width: 42px; height: 24px; flex: none; }\n.switch input { opacity: 0; width: 0; height: 0; }\n.switch span { position: absolute; inset: 0; background: #3a4163; border-radius: 999px; transition: .2s; cursor: pointer; }\n.switch span::after { content: \"\"; position: absolute; width: 18px; height: 18px; left: 3px; top: 3px; background: #fff; border-radius: 50%; transition: .2s; }\n.switch input:checked + span { background: var(--gold); }\n.switch input:checked + span::after { transform: translateX(18px); }\n.switch input:focus-visible + span { outline: 2px solid #fff; outline-offset: 2px; }\n\n.slider { padding: 6px 0 10px; }\n.slider + .slider { border-top: 1px solid rgba(255,255,255,.06); padding-top: 10px; }\n.slider .top { display: flex; justify-content: space-between; align-items: baseline; }\n.slider .site { font-weight: 600; }\n.slider .lvl { color: var(--gold); font-size: 12px; font-weight: 600; text-align: right; max-width: 65%; }\n.slider input[type=range] { width: 100%; accent-color: var(--gold); margin: 8px 0 2px; }\n.slider .ticks { display: flex; justify-content: space-between; color: var(--dim); font-size: 10px; padding: 0 2px; }\n.slider .note { color: var(--dim); font-size: 11px; margin-top: 4px; }\n#fenceSection.off { opacity: .45; }\n\nlabel.num { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 5px 0; font-size: 13px; }\nlabel.num input { width: 64px; background: #161a2c; color: var(--text); border: 1px solid #3a4163; border-radius: 8px; padding: 5px 6px; font: inherit; text-align: center; }\n.hint { color: var(--dim); font-size: 12px; margin: 10px 0 6px; }\n.sites { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; font-size: 13px; }\n.sites label { display: flex; align-items: center; gap: 6px; }\n.sites input { accent-color: var(--gold); }\n\nfooter { text-align: center; color: var(--dim); font-size: 11px; padding: 4px 0 2px; }\n" + `
  .wrap { margin: 0 auto; border-radius: 18px; position: relative; max-width: 380px; width: 100%; }
  .close { position: absolute; right: 12px; top: 12px; width: 32px; height: 32px; border-radius: 50%; border: 0;
    background: #3a4163; color: #fff; font-size: 16px; cursor: pointer; }
  .note-us { color: var(--dim); font-size: 11px; text-align: center; margin: -4px 0 8px; }`;
const UF_PANEL_HTML = "\n  <header>\n    <img src=\"data:image/png;base64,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\" alt=\"\" width=\"32\" height=\"32\">\n    <div>\n      <h1>Unscroll</h1>\n      <p class=\"tag\">Less feed, more you.</p>\n    </div>\n  </header>\n\n  <section class=\"odo\">\n    <div class=\"odo-num\" id=\"odoNum\">0 m</div>\n    <div class=\"odo-cmp\" id=\"odoCmp\">scrolled today</div>\n  </section>\n\n  <section>\n    <h2>Features</h2>\n    <div id=\"features\"></div>\n  </section>\n\n  <section id=\"fenceSection\">\n    <h2>Feed Fence</h2>\n    <div id=\"sliders\"></div>\n  </section>\n\n  <section>\n    <h2>Settings</h2>\n    <label class=\"num\">Scroll budget (screens)\n      <input type=\"number\" id=\"budgetScreens\" min=\"5\" max=\"500\" step=\"5\">\n    </label>\n    <label class=\"num\">Speed bump length (seconds)\n      <input type=\"number\" id=\"speedbumpSeconds\" min=\"3\" max=\"60\">\n    </label>\n    <label class=\"num\">Skip the speed bump for (minutes) after continuing\n      <input type=\"number\" id=\"speedbumpCooldownMin\" min=\"0\" max=\"240\">\n    </label>\n    <p class=\"hint\">Odometer, budget and speed bump run on:</p>\n    <div id=\"sites\" class=\"sites\"></div>\n  </section>\n\n  <footer>Coded with Claude (Opus 5.5) by Anthropic \u00b7 made by TAziz322</footer>\n  ";

async function UF_renderSettings(root) {
  const FEATURES = [
    ['fence', 'Feed Fence', 'Hide endless feeds. Use the sliders below.'],
    ['odometer', 'Scroll Odometer', 'Counts how far you scroll each day.'],
    ['budget', 'Scroll budget', 'After a set number of screens, the feed ends.'],
    ['speedbump', 'Speed bump', 'A short pause before a social site opens.']
  ];

  let S = await UF.getSettings();
  const save = () => UF.saveSettings(S);

  // Features
  const featBox = root.getElementById('features');
  for (const [key, name, desc] of FEATURES) {
    const row = document.createElement('div');
    row.className = 'feat';
    row.innerHTML = `<div class="txt"><div class="name"></div><div class="desc"></div></div>
      <label class="switch"><input type="checkbox" aria-label="${name}"><span></span></label>`;
    row.querySelector('.name').textContent = name;
    row.querySelector('.desc').textContent = desc;
    const cb = row.querySelector('input');
    cb.checked = !!S.features[key];
    cb.addEventListener('change', () => {
      S.features[key] = cb.checked;
      save();
      if (key === 'fence') fenceState();
    });
    featBox.appendChild(row);
  }

  // Sliders
  const fenceSection = root.getElementById('fenceSection');
  const fenceState = () => fenceSection.classList.toggle('off', !S.features.fence);
  fenceState();
  const sliderBox = root.getElementById('sliders');
  for (const [site, labels] of Object.entries(UF.LEVELS)) {
    const wrap = document.createElement('div');
    wrap.className = 'slider';
    wrap.innerHTML = `<div class="top"><span class="site"></span><span class="lvl"></span></div>
      <input type="range" min="1" max="${labels.length}" step="1">
      <div class="ticks">${labels.map((_, i) => `<span>${i + 1}</span>`).join('')}</div>`;
    wrap.querySelector('.site').textContent = UF.SITES[site].label;
    const range = wrap.querySelector('input');
    const lvl = wrap.querySelector('.lvl');
    range.setAttribute('aria-label', `${UF.SITES[site].label} blocking level`);
    range.value = S.levels[site] || 1;
    const show = () => { lvl.textContent = labels[range.value - 1]; };
    show();
    range.addEventListener('input', show);
    range.addEventListener('change', () => { S.levels[site] = Number(range.value); save(); });
    if (site === 'youtube') {
      const n = document.createElement('div');
      n.className = 'note';
      n.textContent = '🎵 Playlists keep working at every level. YouTube Music is never touched.';
      wrap.appendChild(n);
    }
    sliderBox.appendChild(wrap);
  }

  // Numbers
  for (const id of ['budgetScreens', 'speedbumpSeconds', 'speedbumpCooldownMin']) {
    const input = root.getElementById(id);
    input.value = S[id];
    input.addEventListener('change', () => {
      const v = Number(input.value);
      const min = Number(input.min), max = Number(input.max);
      if (Number.isFinite(v)) { S[id] = Math.min(max, Math.max(min, v)); input.value = S[id]; save(); }
    });
  }

  // Sites
  const sitesBox = root.getElementById('sites');
  for (const [key, s] of Object.entries(UF.SITES)) {
    const l = document.createElement('label');
    l.innerHTML = '<input type="checkbox"> <span></span>';
    l.querySelector('span').textContent = s.label;
    const cb = l.querySelector('input');
    cb.checked = S.sites[key] !== false;
    cb.addEventListener('change', () => { S.sites[key] = cb.checked; save(); });
    sitesBox.appendChild(l);
  }

  // Odometer
  const { total } = await UF.todayMeters();
  root.getElementById('odoNum').textContent = UF.formatMeters(total);
  root.getElementById('odoCmp').textContent = `scrolled today · ${UF.compare(total)}`;
}

function UF_openSettings() {
  if (document.getElementById('uf-settings')) return;
  const host = document.createElement('div');
  host.id = 'uf-settings';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + UF_PANEL_CSS + '</style><div class="wrap"><button class="close" aria-label="Close">✕</button>' +
    UF_PANEL_HTML + '<p class="note-us">Changes apply right away.</p></div>';
  host.addEventListener('click', e => { if (e.target === host) host.remove(); });
  root.querySelector('.close').addEventListener('click', () => host.remove());
  document.documentElement.appendChild(host);
  UF_renderSettings(root);
}

function UF_addGear() {
  if (!UF.siteFromHost(location.hostname) || document.getElementById('uf-gear') || !document.body) return;
  const b = document.createElement('button');
  b.id = 'uf-gear'; b.type = 'button'; b.textContent = '⚙️'; b.setAttribute('aria-label', 'Unscroll settings');
  b.addEventListener('click', UF_openSettings);
  document.body.appendChild(b);
}
document.addEventListener('DOMContentLoaded', UF_addGear);
setInterval(UF_addGear, 1500);

async function UF_showDone() {
  ['uf-bump', 'uf-budget', 'uf-panel', 'uf-settings'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
  setInterval(() => document.querySelectorAll('video, audio').forEach(v => { if (!v.paused) v.pause(); }), 300);
  const { total } = await UF.todayMeters();
  const d = document.createElement('div');
  d.id = 'uf-done';
  d.innerHTML = '<div class="uf-card"><div style="font-size:44px">🧱</div><div class="uf-title">Nice. You stepped away.</div>' +
    '<div class="uf-sub">You can close this tab now.</div><div class="uf-num"></div><div class="uf-sub uf-cmp"></div></div>';
  d.querySelector('.uf-num').textContent = UF.formatMeters(total);
  d.querySelector('.uf-cmp').textContent = 'scrolled today · ' + UF.compare(total);
  document.documentElement.appendChild(d);
}

// Unscroll content script: Feed Fence, Scroll Odometer, scroll budget, speed bump.
// Music rule: YouTube playlist pages (and any video playing from a playlist) are never
// paused, covered or redirected. music.youtube.com is excluded in the manifest.
(() => {
  const site = UF.siteFromHost(location.hostname);
  if (!site) return;

  const html = document.documentElement;
  const PX_TO_M = 0.0254 / 96; // one CSS pixel is 1/96 inch
  let S = null;
  let lastHref = '';
  let panelKey = '';

  // ---------- page helpers ----------
  function pageType() {
    const p = location.pathname;
    if (site === 'youtube') {
      if (p === '/') return 'home';
      if (p.startsWith('/watch')) return 'watch';
      if (p.startsWith('/shorts')) return 'shorts';
      if (p.startsWith('/feed/subscriptions')) return 'subs';
      if (p.startsWith('/results')) return 'results';
      if (p.startsWith('/playlist')) return 'playlist';
      return 'other';
    }
    if (site === 'instagram') {
      if (p === '/') return 'home';
      if (/^\/reels(\/|$)/.test(p)) return 'reels';
      if (/^\/explore\/?$/.test(p)) return 'explore';
      if (p.startsWith('/direct')) return 'dm';
      return 'other';
    }
    if (site === 'tiktok') {
      if (p === '/' || p.startsWith('/foryou')) return 'home';
      if (p.startsWith('/messages')) return 'dm';
      return 'other';
    }
    if (site === 'x') {
      if (p === '/home' || p === '/') return 'home';
      if (p.startsWith('/explore')) return 'explore';
      if (p.startsWith('/messages')) return 'dm';
      return 'other';
    }
    if (site === 'reddit') {
      if (/^\/(best|hot|new|top|rising)?\/?$/.test(p)) return 'home';
      if (p.startsWith('/chat') || p.startsWith('/message')) return 'dm';
      return 'other';
    }
    if (site === 'facebook') {
      if (p === '/' || p === '/home.php') return 'home';
      if (p.startsWith('/messages')) return 'dm';
      return 'other';
    }
    return 'other';
  }

  // Pages that must stay friction-free so music keeps playing.
  function isMusicPage() {
    if (site !== 'youtube') return false;
    const u = new URL(location.href);
    return u.searchParams.has('list') || /^\/(playlist|feed\/playlists|feed\/library|feed\/you)/.test(u.pathname);
  }

  function level() {
    if (!S || !S.features.fence) return 1;
    return S.levels[site] || 1;
  }

  function siteOn() {
    return S && S.sites[site] !== false;
  }

  // ---------- Feed Fence ----------
  const PREFIX = { youtube: 'uf-yt', instagram: 'uf-ig', tiktok: 'uf-tt', x: 'uf-x', reddit: 'uf-rd', facebook: 'uf-fb' };

  function applyClasses() {
    const prefix = PREFIX[site];
    [...html.classList].filter(c => c.startsWith('uf-')).forEach(c => html.classList.remove(c));
    const L = level();
    for (let i = 2; i <= L; i++) html.classList.add(`${prefix}-l${i}`);
    html.dataset.ufPage = pageType();
    html.dataset.ufMusic = isMusicPage() ? '1' : '0';
  }

  // Safety stop: if a site keeps bouncing us back (3 redirects in 15 seconds), stop redirecting
  // in this tab and let the CSS hiding / fence panel do the work instead. Prevents reload loops.
  function go(path) {
    const now = Date.now();
    let recent = [];
    try { recent = JSON.parse(sessionStorage.getItem('uf-redirects') || '[]').filter(t => now - t < 15000); } catch (e) {}
    if (recent.length >= 3) return false;
    recent.push(now);
    try { sessionStorage.setItem('uf-redirects', JSON.stringify(recent)); } catch (e) {}
    location.replace(path);
    return true;
  }

  function tiktokFeedPage() {
    return site === 'tiktok' && /^\/(foryou|following|explore|live)?(\/|$)/.test(location.pathname);
  }

  function redirects() {
    const L = level();
    const p = location.pathname;
    if (site === 'youtube' && L >= 2) {
      // A Shorts link still opens, just as a normal video without the endless swipe feed.
      const m = p.match(/^\/shorts\/([\w-]+)/);
      if (m) return go(`/watch?v=${m[1]}`);
    }
    if (site === 'instagram') {
      // Single reels sent by friends (/reel/ID) still open. Only the Reels feed is blocked.
      if (L >= 2 && /^\/reels(\/|$)/.test(p)) return go('/');
      if (L >= 3 && /^\/explore\/?$/.test(p)) return go('/');
      if (L >= 5 && p === '/') return go('/direct/inbox/');
    }
    // TikTok: no redirects. Its sites bounce you back (Following can need a login), so feeds
    // are covered with the fence panel instead. Videos people send you always open.
    if (site === 'reddit') {
      if (L >= 2 && /^\/r\/(popular|all)(\/|$)/i.test(p)) return go('/');
      if (L >= 3 && /^\/explore(\/|$)/.test(p)) return go('/');
    }
    if (site === 'facebook') {
      // The Reels/Video tabs. A single reel or video someone shares (/reel/ID, /watch/?v=) still opens.
      const q = new URLSearchParams(location.search);
      if (L >= 2 && (/^\/reels?\/?$/.test(p) || (/^\/watch\/?$/.test(p) && !q.has('v')))) return go('/');
    }
    return false;
  }

  function panelLinks() {
    const L = level();
    const t = pageType();
    if (site === 'youtube' && ((L >= 4 && t === 'home') || (L >= 5 && t === 'subs'))) {
      const links = [['🎵 Your playlists', '/feed/playlists'], ['📚 Library', '/feed/you']];
      if (L === 4) links.push(['📺 Subscriptions', '/feed/subscriptions']);
      return { sub: 'Search up top, or jump to:', links };
    }
    if (site === 'tiktok') {
      const p = location.pathname;
      const search = '/search?q=';
      if (L >= 4 && tiktokFeedPage())
        return { sub: 'Search for something specific, or open a video someone sent you.', links: [], block: true, search };
      if (L >= 2 && (p === '/' || /^\/foryou(\/|$)/.test(p)))
        return { sub: 'The For You feed is fenced off. Search, or switch to people you follow.', links: [['👥 Following', '/following']], block: true, search };
      if (L >= 3 && /^\/(explore|live)(\/|$)/.test(p))
        return { sub: 'Explore and LIVE are fenced off. Search, or switch to people you follow.', links: [['👥 Following', '/following']], block: true, search };
    }
    if (site === 'instagram' && L >= 4 && t === 'home')
      return { sub: 'Jump to:', links: [['💬 Messages', '/direct/inbox/'], ['🔍 Search', '/explore/search/']] };
    if (site === 'x' && L >= 4 && t === 'home')
      return { sub: 'Jump to:', links: [['💬 Messages', '/messages'], ['🔔 Notifications', '/notifications'], ['🔍 Search', '/explore']] };
    if (site === 'reddit' && L >= 4 && t === 'home')
      return { sub: 'Search up top, pick a subreddit from the menu, or jump to:', links: [['📬 Inbox', '/message/inbox/'], ['🔖 Saved', '/user/me/saved/']] };
    if (site === 'facebook' && L >= 4 && t === 'home')
      return { sub: 'Jump to:', links: [['💬 Messenger', '/messages/'], ['🛒 Marketplace', '/marketplace/'], ['🔔 Notifications', '/notifications/']] };
    return null;
  }

  function updatePanel() {
    const info = panelLinks();
    let el = document.getElementById('uf-panel');
    const key = info ? JSON.stringify(info) : '';
    if (!info) { if (el) el.remove(); panelKey = ''; return; }
    if (!document.body) return;
    if (el && key === panelKey) return;
    if (!el) { el = document.createElement('div'); el.id = 'uf-panel'; document.body.appendChild(el); }
    panelKey = key;
    el.replaceChildren();
    el.classList.toggle('uf-block', !!info.block);
    const h = document.createElement('div'); h.className = 'uf-title'; h.textContent = 'Feed fenced off 🧱';
    const sub = document.createElement('div'); sub.className = 'uf-sub'; sub.textContent = info.sub;
    const row = document.createElement('div'); row.className = 'uf-links';
    for (const [label, href] of info.links) {
      const a = document.createElement('a'); a.href = href; a.textContent = label; row.appendChild(a);
    }
    el.append(h, sub, row);
    if (info.search) {
      const f = document.createElement('form'); f.className = 'uf-search';
      const inp = document.createElement('input'); inp.type = 'search'; inp.placeholder = 'Search ' + UF.SITES[site].label;
      const btn = document.createElement('button'); btn.type = 'submit'; btn.textContent = 'Search';
      f.append(inp, btn);
      f.addEventListener('submit', e => {
        e.preventDefault();
        if (inp.value.trim()) location.href = info.search + encodeURIComponent(inp.value.trim());
      });
      el.insertBefore(f, row);
    }
  }

  // Full-screen fence (TikTok level 4): keep videos behind it from playing.
  function pauseBehindBlock() {
    if (document.querySelector('#uf-panel.uf-block'))
      document.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause(); });
  }

  // TikTok's phone site uses changing class names, so find its tabs by their text,
  // but only inside navigation bars/headers so videos and comments are never touched.
  function tiktokNav() {
    if (site !== 'tiktok' || level() < 2 || !document.body) return;
    const navSel = 'nav, header, [role="tablist"], [data-e2e*="nav"], [data-e2e*="tab"], [class*="Nav"], [class*="Tab"], [class*="Header"]';
    document.querySelectorAll('a, button, [role="tab"], span, p, div').forEach(el => {
      if (el.childElementCount > 2) return;
      const t = (el.textContent || '').trim();
      let tag = null;
      if (/^for you$/i.test(t)) tag = 'tt2';
      else if (/^(explore|live)$/i.test(t)) tag = 'tt3';
      if (!tag || !el.closest(navSel)) return;
      const target = el.closest('a, button, [role="tab"], li') || el;
      target.dataset.ufHidden = tag;
    });
  }

  // Some suggestion blocks have no stable class, only a text label, so find them by text.
  // Hidden blocks get data-uf-hidden; CSS only hides them while the slider is high enough.
  const TEXT_HIDE = {
    instagram: {
      re: /^(suggested for you|suggested posts|suggested reels|suggested threads)$/i,
      box: el => el.closest('article') || climb(el, 3)
    },
    x: {
      re: /^(who to follow|you might like|trending now|what’s happening|what's happening)$/i,
      box: el => el.closest('[data-testid="cellInnerDiv"]') || el.closest('aside, section') || climb(el, 3)
    },
    reddit: {
      re: /^(suggested for you|because you visited this community|because you've shown interest in a similar community|popular near you|similar to)/i,
      box: el => el.closest('shreddit-post, article, faceplate-tracker[noun="post"]') || null
    },
    facebook: {
      re: /^(suggested for you|people you may know|reels and short videos|reels|suggested groups)$/i,
      box: el => {
        const feed = el.closest('[role="feed"]');
        if (!feed) return null; // leave the left menu alone
        let n = el;
        while (n.parentElement && n.parentElement !== feed) n = n.parentElement;
        return n;
      }
    }
  };

  function climb(el, n) {
    let t = el;
    for (let i = 0; i < n && t.parentElement && t.parentElement !== document.body; i++) t = t.parentElement;
    return t;
  }

  function hideByText() {
    const rule = TEXT_HIDE[site];
    if (!rule || level() < 3 || !document.body) return;
    document.querySelectorAll('span:not([data-uf-checked]), h2:not([data-uf-checked]), h3:not([data-uf-checked]), h4:not([data-uf-checked])').forEach(el => {
      el.dataset.ufChecked = '1';
      if (el.childElementCount > 1) return;
      if (!rule.re.test((el.textContent || '').trim())) return;
      const target = rule.box(el);
      if (target) target.dataset.ufHidden = '1';
    });
  }

  // X keeps "For you" and "Following" on the same URL, so switch tabs instead of redirecting.
  let lastTabClick = 0;
  function xTabs() {
    if (site !== 'x' || level() < 2 || pageType() !== 'home') return;
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const forYou = tabs.find(t => /^for you$/i.test(t.textContent.trim()));
    const following = tabs.find(t => /^following$/i.test(t.textContent.trim()));
    if (!forYou) return;
    (forYou.closest('[role="presentation"]') || forYou).dataset.ufHidden = 'tab';
    if (forYou.getAttribute('aria-selected') === 'true' && following && Date.now() - lastTabClick > 2000) {
      lastTabClick = Date.now();
      following.click();
    }
  }

  // ---------- Scroll Odometer + budget tracking ----------
  let pendingPx = 0;
  let lastWinY = window.scrollY;
  const lastPos = new WeakMap();
  let budgetPx = Number(sessionStorage.getItem('uf-budget-px') || 0);
  let budgetExtra = Number(sessionStorage.getItem('uf-budget-extra') || 0);

  document.addEventListener('scroll', e => {
    const t = e.target;
    let d = 0;
    if (t === document || t === document.documentElement || t === document.body) {
      const y = window.scrollY; d = Math.abs(y - lastWinY); lastWinY = y;
    } else if (t instanceof Element) {
      const prev = lastPos.has(t) ? lastPos.get(t) : t.scrollTop;
      d = Math.abs(t.scrollTop - prev); lastPos.set(t, t.scrollTop);
    }
    if (!d || d > 5000) return; // ignore jumps like "back to top"
    pendingPx += d;
    budgetPx += d;
    checkBudget();
  }, { capture: true, passive: true });

  async function flushOdometer() {
    if (!S || !S.features.odometer || !siteOn() || pendingPx <= 0) { pendingPx = 0; return; }
    const add = pendingPx * PX_TO_M;
    pendingPx = 0;
    const key = UF.todayKey();
    const got = await chrome.storage.local.get(key);
    const bySite = got[key] || {};
    bySite[site] = (bySite[site] || 0) + add;
    await chrome.storage.local.set({ [key]: bySite });
  }

  let pillHidden = false;
  async function updatePill() {
    let pill = document.getElementById('uf-odo');
    if (!S || !S.features.odometer || !siteOn() || pillHidden || !document.body) { if (pill) pill.remove(); return; }
    const { total } = await UF.todayMeters();
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'uf-odo';
      pill.title = 'Scrolled today on social sites. Tap to hide on this page.';
      pill.addEventListener('click', () => { pillHidden = true; pill.remove(); });
      document.body.appendChild(pill);
    }
    pill.textContent = `📏 ${UF.formatMeters(total)} today`;
  }

  // ---------- scroll budget ----------
  function checkBudget() {
    sessionStorage.setItem('uf-budget-px', String(Math.round(budgetPx)));
    if (!S || !S.features.budget || !siteOn() || isMusicPage() || pageType() === 'dm') return;
    if (document.getElementById('uf-budget')) return;
    const screens = budgetPx / Math.max(window.innerHeight, 1);
    if (screens < S.budgetScreens + budgetExtra) return;

    const o = document.createElement('div');
    o.id = 'uf-budget';
    o.innerHTML = `
      <div class="uf-card">
        <div class="uf-big">🎉</div>
        <div class="uf-title">You're caught up</div>
        <div class="uf-sub">That's ${Math.round(screens)} screens of scrolling on ${UF.SITES[site].label}.</div>
        <div class="uf-buttons">
          <button class="uf-primary" data-act="done">I'm done</button>
          <button data-act="more">10 more screens</button>
        </div>
      </div>`;
    o.addEventListener('click', e => {
      const act = e.target && e.target.dataset && e.target.dataset.act;
      if (act === 'done') UF_showDone();
      if (act === 'more') {
        budgetExtra = Math.ceil(screens - S.budgetScreens) + 10;
        sessionStorage.setItem('uf-budget-extra', String(budgetExtra));
        o.remove();
      }
    });
    (document.body || html).appendChild(o);
  }

  // ---------- speed bump ----------
  async function maybeSpeedBump() {
    if (!S.features.speedbump || !siteOn() || isMusicPage()) return;
    const { lastPass = {} } = await chrome.storage.local.get('lastPass');
    if (Date.now() - (lastPass[site] || 0) < S.speedbumpCooldownMin * 60000) return;

    let left = Math.max(1, Math.round(S.speedbumpSeconds));
    const o = document.createElement('div');
    o.id = 'uf-bump';
    o.innerHTML = `
      <div class="uf-card">
        <div class="uf-breath"><span class="uf-count">${left}</span></div>
        <div class="uf-title">Hold up a sec ✋</div>
        <div class="uf-sub">You're opening ${UF.SITES[site].label}. Breathe in as the circle grows, out as it shrinks.</div>
        <input class="uf-why" type="text" placeholder="What are you here for? (optional)" maxlength="80">
        <div class="uf-buttons">
          <button class="uf-primary" data-act="leave">Leave</button>
          <button data-act="go" disabled>Continue</button>
        </div>
      </div>`;
    html.appendChild(o);

    // Keep videos from autoplaying behind the bump (never runs on playlist pages).
    const pauser = setInterval(() => document.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause(); }), 300);
    const countEl = o.querySelector('.uf-count');
    const goBtn = o.querySelector('[data-act="go"]');
    const timer = setInterval(() => {
      left -= 1;
      countEl.textContent = left > 0 ? left : '✓';
      if (left <= 0) { clearInterval(timer); goBtn.disabled = false; }
    }, 1000);

    o.addEventListener('click', async e => {
      const act = e.target && e.target.dataset && e.target.dataset.act;
      if (act === 'leave') UF_showDone();
      if (act === 'go' && left <= 0) {
        clearInterval(pauser);
        const { lastPass: lp = {} } = await chrome.storage.local.get('lastPass');
        lp[site] = Date.now();
        await chrome.storage.local.set({ lastPass: lp });
        o.remove();
      }
    });
  }

  // ---------- main loop ----------
  function onNav() {
    if (redirects()) return;
    applyClasses();
    panelKey = '';
    updatePanel();
  }

  async function init() {
    S = await UF.getSettings();
    lastHref = location.href;
    onNav();
    maybeSpeedBump();

    chrome.storage.onChanged.addListener(async (changes, area) => {
      if (area === 'sync' && changes.settings) {
        S = await UF.getSettings();
        onNav();
        updatePill();
      }
      if (area === 'local' && changes[UF.todayKey()]) updatePill();
    });

    // Single-page sites change URL without reloading, so watch for it.
    setInterval(() => {
      if (location.href !== lastHref) { lastHref = location.href; onNav(); }
      updatePanel();
      hideByText();
      xTabs();
      tiktokNav();
      pauseBehindBlock();
    }, 700);
    setInterval(flushOdometer, 3000);
    window.addEventListener('pagehide', flushOdometer);
    document.addEventListener('DOMContentLoaded', updatePill);
    updatePill();
  }

  init();
})();

}
// Wait until the page has an <html> element (some managers run scripts before it exists).
if (document.documentElement) UF_start();
else new MutationObserver((m, o) => { if (document.documentElement) { o.disconnect(); UF_start(); } }).observe(document, { childList: true });
})();
