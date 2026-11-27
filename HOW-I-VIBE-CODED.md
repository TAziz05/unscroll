# Behind the Build: Unscroll

Unscroll was vibe coded with Claude (Opus 5.5) by Anthropic. The idea, the features I wanted and every call about how it should work were mine. Claude wrote the code, tested it and explained my options when I hit walls. This is how it came together over one long conversation.

## Where it started

I asked Claude a simple question: what could we build to stop people from doomscrolling, especially on social media?

Claude pitched a few separate ideas:

- a **speed bump** page that shows up before a social app opens
- a **Feed Fence** that hides the endless parts of sites, like Shorts and "Suggested for you"
- a **Scroll Odometer** that shows how far you've physically scrolled
- a **scroll budget** that gives the feed an ending

I didn't want to pick one. My idea was to put all of them into one app where you **toggle on whichever ones you want**. I also wanted Feed Fence to be a **slider instead of an on/off switch**: slide it a little and Shorts disappear, a bit more and "Suggested for you" goes, more still and the whole home page is gone.

## Figuring out how it could work on a phone

Claude was upfront that a phone app can't change what's inside the real Instagram or TikTok apps. Only a page in a browser can be changed like that. That actually worked out, because I had already deleted the social apps from my phone and was using the websites in my browser. So the plan became a **browser extension**.

Two rules I set early:

- **YouTube playlists can never be blocked.** I listen to music while driving and don't want to pick up my phone just to keep it playing. So playlist pages never get the speed bump or scroll budget, nothing pauses them, and YouTube Music is ignored completely.
- **It has to work on every major site,** not just the ones I use, because if I share it I want anyone to be able to use it. That's how it ended up covering YouTube, Instagram, TikTok, X, Reddit and Facebook, each with its own slider.

Another rule came from Claude's side that I liked: **links people send you always open.** A single TikTok video or reel from a friend still works. Only the endless feeds get fenced off.

## How Claude tested it

Claude couldn't open the real social sites from its workspace, so it built **fake copies of each site's pages** and ran the extension on them in Chrome. It checked things like: did the Shorts shelf disappear, did a Shorts link open as a normal video, did a playlist skip the speed bump, and did everything come back when the slider went back to 1. Then I tested it for real.

## The walls we hit

**My Mac couldn't run Xcode.** The normal way to get an extension into iPhone Safari is to build it with Xcode. The current Xcode needs an Apple silicon Mac, and mine is a 2020 Intel MacBook Air. Claude looked up the older Xcode versions that still run on my Mac, but they only officially support older iPhone software, so we looked for another way.

**Orion said "Invalid extension."** First we tried Orion, an iPhone browser that can install extensions from a file. My first upload failed because the extension's main file was inside a folder in the zip instead of at the top. Claude rebuilt it a few different ways and the fixed zip worked.

**I wanted to keep using Safari.** So Claude turned Unscroll into a **userscript** that runs in Safari through the free Userscripts app. Safari has no spot for a settings popup, so it added a small ⚙️ button on each site that opens the same settings. While testing, the userscript crashed when it ran before the page existed, so Claude made it wait for the page first.

**TikTok fought back.** This was the trickiest part, and it took me reporting problems from my phone and Mac to sort out:

- Level 3 didn't hide anything on my phone, because TikTok's phone site uses different, constantly changing page code. Claude switched to finding the Explore and LIVE tabs by their names, but only inside menus so a LIVE badge on a video is never touched.
- Level 4 put TikTok in a **reload loop**. Unscroll sent me to the Messages page, but TikTok's phone site doesn't have one, so it bounced me back to For You, over and over. Claude added a **safety stop** to every site: if a site bounces Unscroll back 3 times in 15 seconds, it stops redirecting in that tab.
- On my Mac, the For You buttons disappeared but I could still watch the For You feed, because the Following page bounced me back too. The final fix was to **stop redirecting on TikTok completely** and cover the feeds with a "Feed fenced off" panel that has a search box, and pause the video behind it.

## Who did what

**Me (TAziz322):** the idea, combining everything into one app with toggles, the Feed Fence slider, the playlist rule, covering every major site, keeping Safari, and testing on my real phone and Mac to find what broke.

**Claude:** writing the extension and the userscript, the levels for each site, the fake-site tests, researching the Xcode, Orion and Userscripts options, and fixing the bugs I found.

## What's next

- Fixing hiding rules as the sites change their page code.
- Maybe the Chrome Web Store, so people can install it in one click.

---

Made by TAziz322 · Coded with Claude (Opus 5.5) by Anthropic
