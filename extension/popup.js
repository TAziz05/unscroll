(async () => {
  const FEATURES = [
    ['fence', 'Feed Fence', 'Hide endless feeds. Use the sliders below.'],
    ['odometer', 'Scroll Odometer', 'Counts how far you scroll each day.'],
    ['budget', 'Scroll budget', 'After a set number of screens, the feed ends.'],
    ['speedbump', 'Speed bump', 'A short pause before a social site opens.']
  ];

  let S = await UF.getSettings();
  const save = () => UF.saveSettings(S);

  // Features
  const featBox = document.getElementById('features');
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
  const fenceSection = document.getElementById('fenceSection');
  const fenceState = () => fenceSection.classList.toggle('off', !S.features.fence);
  fenceState();
  const sliderBox = document.getElementById('sliders');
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
    const input = document.getElementById(id);
    input.value = S[id];
    input.addEventListener('change', () => {
      const v = Number(input.value);
      const min = Number(input.min), max = Number(input.max);
      if (Number.isFinite(v)) { S[id] = Math.min(max, Math.max(min, v)); input.value = S[id]; save(); }
    });
  }

  // Sites
  const sitesBox = document.getElementById('sites');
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
  document.getElementById('odoNum').textContent = UF.formatMeters(total);
  document.getElementById('odoCmp').textContent = `scrolled today · ${UF.compare(total)}`;
})();
