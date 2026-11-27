# Unscroll

**Less feed, more you.** Unscroll is a free browser extension and Safari userscript that helps you stop doomscrolling on YouTube, Instagram, TikTok, X, Reddit and Facebook, without deleting your accounts or losing the parts you actually use.

![Unscroll settings, speed bump and Feed Fence](docs/preview.png)

## Features

Each one can be turned on or off.

- **Feed Fence:** a slider for each site that hides more of the endless feed the higher you set it.
- **Scroll Odometer:** counts how far you scroll each day ("about the size of the Eiffel Tower").
- **Scroll budget:** after a set number of screens, the feed ends with a "You're caught up" screen.
- **Speed bump:** a short breathing pause before a social site opens, with Leave and Continue buttons.

### Feed Fence levels

| Level | YouTube | Instagram |
|---|---|---|
| 1 | Off | Off |
| 2 | Shorts hidden (Shorts links open as normal videos) | Reels feed hidden |
| 3 | + Suggested videos (sidebar & end screens) | + Explore & "Suggested for you" |
| 4 | + Home feed | + Home feed (DMs & search stay) |
| 5 | Search + your playlists only | Messages only |

| Level | TikTok | X / Twitter | Reddit | Facebook |
|---|---|---|---|---|
| 1 | Off | Off | Off | Off |
| 2 | For You feed covered | "For you" tab hidden (Following only) | Popular & All hidden | Reels, Stories & Video tab hidden |
| 3 | + Explore & LIVE | + Trends, Explore & "Who to follow" | + Recommended posts & Explore | + "Suggested for you" & "People you may know" |
| 4 | + Following feed (search still works) | + Home timeline (DMs & search stay) | + Home feed (your subreddits stay) | + News feed (Messenger & Marketplace stay) |

**Links people send you always open**: a single TikTok video, Facebook or Instagram reel, or YouTube Short. Only the endless feeds get blocked.

### Music-friendly

- Playlist pages, and any video playing from a playlist, never get the speed bump or scroll budget, and Unscroll never pauses them.
- The playlist queue next to the player is never hidden.
- music.youtube.com is ignored completely.

## Install

### Chrome (and other Chromium browsers) on a computer

1. Download this repo: **Code → Download ZIP**, then unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `extension` folder.
4. Pin Unscroll from the puzzle-piece menu and click it to change settings.

### Safari on iPhone or iPad (userscript)

1. Install the free **Userscripts** app from the App Store.
2. Open it once and choose a folder for your scripts.
3. Go to **Settings → Apps → Safari → Extensions → Userscripts**, turn it on, and allow it on all websites.
4. Save [`userscript/unscroll.user.js`](userscript/unscroll.user.js) into the folder from step 2.
5. Open a social site in Safari. Tap the small **⚙️** button in the corner for settings.

The userscript has every feature of the extension. Since Safari has no popup for userscripts, settings open from the ⚙️ button instead.

## Privacy

Unscroll has no servers, no accounts and no tracking. It makes no network requests. Your settings and odometer count stay in your browser.

## Heads-up

Social sites change their page code often, so something that was hidden can come back. The hiding rules live in `extension/content.css` and `extension/content.js`, so a fix is usually one line. If you spot one, open an issue.

## For developers

- `extension/`: the Manifest V3 extension (`content.js` and `content.css` run on the sites, `popup.*` is the settings panel).
- `userscript/build.py`: builds `unscroll.user.js` from the extension code. Run `python3 userscript/build.py` after changing anything in `extension/`.

## Behind the Build

Unscroll was vibe coded with Claude: my idea and direction, Claude's code. Read [how it came together](HOW-I-VIBE-CODED.md).

---

Made by TAziz322 · Coded with Claude (Opus 5.5) by Anthropic
