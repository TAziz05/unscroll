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
      if (act === 'done') location.href = chrome.runtime.getURL('done.html');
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
      if (act === 'leave') location.href = chrome.runtime.getURL('done.html');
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
