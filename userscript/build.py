import base64, re, json
import os
U=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'extension') + '/'
shared=open(U+'shared.js').read()
content=open(U+'content.js').read()
ccss=open(U+'content.css').read()
pcss=open(U+'popup.css').read()
popjs=open(U+'popup.js').read()
icon=base64.b64encode(open(U+'icons/icon48.png','rb').read()).decode()

n=content.count("location.href = chrome.runtime.getURL('done.html')")
assert n==2, n
content=content.replace("location.href = chrome.runtime.getURL('done.html')","UF_showDone()")

# settings panel css: scope popup css into shadow root
pcss=pcss.replace(':root {',':host {').replace('body {','.wrap {').replace('body { width: auto; }','.wrap { width: auto; }')
pcss=pcss.replace('@media (max-width: 500px) { .wrap { width: auto; } }','@media (max-width: 500px) { .wrap { width: 100%; } }')

body_html=open(U+'popup.html').read()
body_html=body_html.split('<body>')[1].split('<script')[0]
body_html=body_html.replace('src="icons/icon48.png"',f'src="data:image/png;base64,{icon}"')

popjs=popjs.strip()
assert popjs.startswith('(async () => {') and popjs.endswith('})();')
popjs='async function UF_renderSettings(root) {'+popjs[len('(async () => {'):-len('})();')]+'}'
popjs=popjs.replace('document.getElementById','root.getElementById')

header='''// ==UserScript==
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
'''

shim = r'''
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
'''


EXTRA_CSS = """
#uf-gear { position: fixed; right: 12px; bottom: 76px; z-index: 2147483000; width: 38px; height: 38px;
  border-radius: 50%; border: 0; background: rgba(34,40,64,.92); color: #ffc457; font-size: 19px; line-height: 38px;
  text-align: center; cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.3); padding: 0; }
#uf-settings { position: fixed; inset: 0; z-index: 2147483500; background: rgba(10,12,22,.6);
  display: flex; align-items: flex-start; justify-content: center; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 24px 10px; }
#uf-done { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center;
  background: #161a2c; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important; }
#uf-done .uf-card { width: min(380px, 90vw); background: #222840; color: #fff; border-radius: 22px; padding: 28px 22px; text-align: center; }
#uf-done .uf-title { font-size: 22px; font-weight: 700; margin: 6px 0; }
#uf-done .uf-sub { font-size: 14px; color: #a5abc6; }
#uf-done .uf-num { color: #ffc457; font-size: 26px; font-weight: 800; margin-top: 16px; }
"""

ui = r"""
// ---------- userscript-only UI: settings button + panel, and the "done" screen ----------
const UF_PANEL_CSS = __PCSS__ + `
  .wrap { margin: 0 auto; border-radius: 18px; position: relative; max-width: 380px; width: 100%; }
  .close { position: absolute; right: 12px; top: 12px; width: 32px; height: 32px; border-radius: 50%; border: 0;
    background: #3a4163; color: #fff; font-size: 16px; cursor: pointer; }
  .note-us { color: var(--dim); font-size: 11px; text-align: center; margin: -4px 0 8px; }`;
const UF_PANEL_HTML = __HTML__;

__POPJS__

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
"""
ui = ui.replace('__PCSS__', json.dumps(pcss)).replace('__HTML__', json.dumps(body_html)).replace('__POPJS__', popjs)

css_inject = 'const UF_CSS = ' + json.dumps(ccss + EXTRA_CSS) + """;
(function addCss() {
  const s = document.createElement('style'); s.id = 'uf-style'; s.textContent = UF_CSS;
  (document.head || document.documentElement).appendChild(s);
})();
"""

out = header + '\n(() => {\nfunction UF_start() {\n' + shim + '\n' + css_inject + '\n' + shared + '\n' + ui + '\n' + content + '''
}
// Wait until the page has an <html> element (some managers run scripts before it exists).
if (document.documentElement) UF_start();
else new MutationObserver((m, o) => { if (document.documentElement) { o.disconnect(); UF_start(); } }).observe(document, { childList: true });
})();
'''
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'unscroll.user.js'),'w').write(out)
print(len(out))
