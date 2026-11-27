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
