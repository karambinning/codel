# Codel launch audit

Branch `dev` (local only: not pushed, not merged, not deployed). Date: 7 December 2026.
`main` = live (GitHub Pages deploys every push to main). Nothing in `video/` or `brand/` was touched.

## The shared standard

Every page is scored against the same bar:

1. **Look**: Menlo terminal type, box-drawing windows (`win()`), `[ bracket ]` buttons, the page's theme (advent = red/green/gold, everything else = classic colour theme), a glowing block-letter header or hero on top-level pages.
2. **Phone (375px)**: every control reachable, nothing overlapping, no sideways scroll, inputs 16px on iOS.
3. **States**: loading, empty, error and offline (`codel-api` off on GitHub Pages) each say something useful.
4. **Copy**: short, lower-case terminal voice, says what to do next.
5. **Accessibility**: real links/buttons, labels on inputs, `aria-*` on custom widgets, reduced-motion respected.

Score: ✅ meets it · ⚠️ minor gaps · ❌ below.

## Pages: before → after

| Page (route) | Before | After |
|---|---|---|
| Advent home (`#/`) | ✅ flagship: hero, tree of door terminals, news, pulse | ✅ tiles now: gallery · zen · campaign·16/12 · learn·lock · versus · stats · help · share |
| Classic home (`#/classic`) | ✅ 3 daily cards | ✅ 4 cards: easy / medium / hard / **MEGA** (gold card, always open) |
| Play (`#/play/<id>`) | ✅ | ✅ unchanged; MEGA and the new hard pool play through it |
| Result dialog | ✅ | ✅ unchanged |
| Studio (`#/studio`) | ✅ live sandbox, animation (`draw(x,y,t)`, `frame(t,dt)`), games, send to a friend, wallpaper | ✅ **untouched on purpose** (user is coding in it live). Storage keys unchanged. Animation already supported: verified the sandbox starts and runs frames |
| Gallery (`#/gallery`, `/top`, `/week`) | ⚠️ featured pieces credited to "tester" / "codel" | ✅ every code-made / tester piece reads "by tester (Claude)" / "by codel (Claude)"; header says "coded by the codel team (Claude)" |
| Art view (`#/art/<id>`) | ✅ | ✅ credit fixed the same way |
| Stats (`#/stats`) | ✅ | ✅ moved in the nav to sit next to Profile (where Learn was) |
| Zen (`#/zen`) | ✅ public | ✅ public, unchanged |
| Campaign (`#/campaign`) | ⚠️ "season 1 is locked" + real chapter names | ✅ **release countdown to 16 Dec 2026** (days:hours:mins:secs) and a level list of **scrambled, re-glitching text** in the chapter colours (nothing final leaks). Owner preview still works on localhost with `?campaign` |
| Learn (`#/learn`) | ⚠️ last in the nav, "β" tag | ✅ locked (lock screen + 5 beta lessons, as before), now **between Campaign and Versus** in nav and home tiles, tagged `·lock` |
| Versus (`#/versus/...`) | ❌ one list of link duels, "groups come later" | ✅ full section, see below |
| Versus make (`#/vs/make/<id>`) | ✅ | ✅ online it also drops the picture in the friend's inbox |
| Challenge link (`#/c/...`) | ✅ | ✅ also logs to the versus inbox |
| Shop (`#/shop`) | ✅ daily shop | ✅ daily shop kept as is + **catalog** (`#/shop/catalog`) with 8 sections (avatars, avatar colours, frames, name colours, titles, themes, music, zen looks); each section lists every item, owned/use, buy if in today's stock, or the date it next turns up |
| Profile (`#/profile`) | ⚠️ "undefined badges" in header; campaign count for a locked mode | ✅ header fixed; versus wins instead; new **DEVICES** panel (move profile to another device) |
| Restore (`#/restore/...`) | — | ✅ new: shows what's in a profile, merges on a yes |
| Help / feedback dialogs | ✅ | ✅ unchanged |
| 404 | ✅ | ✅ |
| privacy.html | ⚠️ didn't cover versus server data or device codes | ✅ updated (versus online data, inbox retention, 30-day device codes, links never touch the server) |
| terms.html | ✅ | ✅ |
| Nav on phones | ❌ 13 items in a sideways strip, most off-screen at 375px | ✅ `[≡ menu]` opens a 3-column sheet; every page reachable |

## Versus: what's built

Researched patterns: Duolingo leagues (weekly cohorts of ~30, tiers, promotion/demotion lines), Chess.com (challenges, inbox, clubs), Wordle-style friend groups, Clash Royale clans (join code, owner roles).

- **Tabs**: inbox · friends · groups · league · history, plus a YOU card (friend id, invite link, record).
- **Inbox**: pictures, results, challenges, invites and nudges. Unread badge on the nav. Mark read, clear. Online it also pulls the server inbox.
- **Friends**: link duels as before, plus add by 10-letter friend id, nudge, challenge on today's puzzle (server inbox online, a link offline), remove.
- **Groups** (online): create (name filter, 10 per player, 8/day per network), join with a 6-letter code, up to 50 members, **today** and **this week** tables built from real daily results, owner can remove, leaving hands ownership to the longest member.
- **Leagues** (online): 6 tiers `BIT → BYTE → WORD → BLOCK → KERNEL → ROOT`, weekly (Monday UTC) cohorts of 30. Points = sum of best scores on puzzles finished that week. Top 5 go up (fewer in small cohorts), bottom 5 go down from tier 2 up, inactive players drop. Ladder + table with ▲/▼ zones and a week countdown.
- **History**: every finished round (yours, and theirs on your picture), wins/losses.
- **Server**: `api/versus.js` (`POST /api/vs` with `op`), new tables in `schema.sql`. A player's private id claims their public friend id, so nobody can act as someone else. Messages only between friends or group mates, rate limits on everything, inbox capped at 60.
- **Offline** (GitHub Pages): inbox, friends, link duels and history all work. Groups and leagues show an "online play" panel instead.

Tested end to end in the browser as two players (alice and bob): invite link → bob makes a picture → alice's inbox → play → 100% → round + history; group create → table; league join; device code → restore on a fresh device (studio code on that device kept). `tests/versus.test.mjs` covers claim/impersonation, friends, inbox, groups, kick/leave/hand-over, league zones, sync.

## Profiles across devices

- **Online**: "move to another device" stores a compressed profile under an 8-letter code for 30 days (`POST /api/sync`). Type the code (or open the link) on the other device.
- **Anywhere** (incl. GitHub Pages now): a transfer link or a `.codel` file carrying the compressed profile.
- Merge rules: best score per puzzle wins, items/friends/history join up, the device takes the restored name and ids (so leaderboards follow you), **Studio code already on the device is never overwritten**.
- Server-side next step for a real login: magic-link email needs an email sender (e.g. Cloudflare Email Workers or Resend), an `accounts` table keyed by email hash linking to `player`, and a short-lived token table. Not built.

## Daily difficulty

- **Easy**: unchanged (12).
- **Medium**: the old medium set plus the old hard set (24); the moved pictures keep their 1000-char budget.
- **Hard**: a new pool of 12 at 64x24–28, combining line art, shading, 3D, fractals and reflections; budget 1000: Moonlit Castle, Iso City, Mandelbrot, Sphere & Shadow, Icosahedron, Mountain Range, Ferris Wheel, Steam Train, Chess Pieces, Torus Knot, Ocean Sunset, Clockwork.
- **MEGA** (4th daily, always open, no budget beyond the 5000 limit): 8 at 80x32: Still Life, Donut Mirror, Menger Sponge, Ringed Giant, Three Spheres, Colonnade, Julia Bloom, Snowman. Gold card on the classic home.
- Every target comes from a reference `draw`, so all are solvable; render time per grid is under 50 ms. Tests cover 4 tiers, per-item budgets, render speed, and no repeats within 5 weeks.
- Note: this changes today's medium and hard pictures for anyone mid-puzzle when it ships.

## Advent doors (reworked)

All 25 doors redrawn so each picture reads clearly as its subject, and they ramp up steadily: week 1 one rule each on small grids (25x11 → door 07 Snowflake, 41x19, six arms with side branches), week 2 circles, curves and outlines, week 3 scenes from parts with slopes and shading (lighting on the pudding, a five-point star polygon), last days whole scenes (Village at Night 61x22, Fireplace 59x24, The Grand Tree 65x28). Dates, unlock logic and ids unchanged; no char budgets. Doors 1–7 solved at 100% in the browser; every door's reference solution reproduces its target in the player runtime (tests). Players who already finished doors 1–7 keep their scores but will see the new pictures.

## Round 3: home, studio code book, social gallery, shop, boards, accounts

| Page | Change |
|---|---|
| Home (`#/`) | Campaign and Learn tiles: no date, no "locked" word; a yellow padlock box instead, still open on click. Nav links match. Others unchanged |
| Studio (`#/studio`) | `[api]` became **`[code book]`**: functions + controls (every function, event and input, each with a copy/insert example), 8 recipes (christmas tree with lights, bouncing ball, catch the presents, fireworks, countdown, plasma, snake, 3D cube), 13 snippets, search, and **my code** (the last 10 versions of your code, kept whenever a recipe or example replaces it). Storage key `store.studio` untouched; backups go in a new key `studioBackups` |
| Gallery / art view | Comments (post, delete by author or artist, report; hidden after reports from 3 networks), share button with a count, 💬 count on cards, comment notifications in the versus inbox |
| Shop (`#/shop`) | Rare-only shop: 2 featured + 10 daily + exclusive one-day drops, nothing two days running, new/last-seen labels, next-drop teaser. Common items (under 100 bits) free for everyone, earlier purchases refunded. Catalog kept, with drop states. See `review/research-krillion-and-shops.md` |
| Stats (`#/stats`) | LEADERBOARDS window: global / friends / national tabs × this week / streak / perfect |
| Profile (`#/profile`) | YOU, ANYWHERE: claim a name + secret once, sign in on any device; auto backup every 90 s and on leaving |
| privacy.html | Comments, shares, country code, accounts (salted hash only) |

Browser-tested on the local server (port 8790): padlock tiles, boards, account claim + sign-in on a fresh device, comment / like / share, shop and catalog at 375 px and desktop (no sideways scroll, no console errors), code book tabs, load + run, and my code restore list.

## Round 4: two scores, no draw mode, result film, history, wallpapers

| Area | Change |
|---|---|
| Scoring (every mode) | Two scores everywhere: **visual accuracy** (the % match, as before) and **code accuracy** = 75% length against par (the reference solution's char count, or the friend's code in versus) + 25% runs (each run after the first costs 15), scaled by visual. Shown in the play view (SCORE window + stdout per run), the result, share text, challenge text, versus result and stats (averages + per-day history). `codeScore` in `engine.js`, tests in `tests/scores.test.mjs` |
| Draw mode | **Removed**: no "no code? draw it" button, no paint panel, no half-bits, gone from the shop's bits table. Old saves load: painted cells are dropped, unfinished hand-painted attempts restart so runs count, finished ones keep their (unranked) result. The "no code, no problem" badge is retired: kept only for people who earned it |
| Canvas bug ("drawn code stays on the canvas") | Cause found: the draw-mode paint layer (`pr.paint`) survived "back to code" and kept showing on YOURS, and once used it made every later run "practice". Removed with draw mode, and old saves are cleaned on load. Also: the zen drawing layer now clears when you leave zen. Studio runs always start on a fresh canvas (new canvas + worker per run) |
| Result | Plays as a short film: your picture builds row by row, then visual % and code % count up, then the rest slides in (reduced motion: shown at once). **share video**: a 6 second 1080x1080 clip of the same (mp4 on Safari, webm elsewhere), shared as a file on phones or downloaded |
| History (`#/history`) | New nav page: 18-moment timeline (1804 looms → AI today) with tiny ASCII art, and **the hits**: 11 classics written fresh (10 PRINT maze, Sierpinski, Mandelbrot, plasma, Rule 30, Game of Life, ASCII donut, starfield, Pong, Lissajous, sine scroller) with live previews, *open in studio* (backs up your code first), *learn it* walkthroughs, copy. `public/js/history.js`, tests run every hit in both runtimes |
| Wallpaper | One **set as wallpaper** button in Studio, Zen, gallery pieces and results. Phones: PNG at the exact screen size, shared to the share sheet (Android "set as wallpaper"; iPhone tip). Desktop: screen size / 4K / 5K, plus a **live wallpaper link** (`#/wall/<payload>`, full screen, no chrome, pauses when hidden) with Plash (Mac) and Lively / Wallpaper Engine (Windows) steps. Zen also: 10 s looping video. Payload rules in `public/js/wall.js` (code printable ASCII ≤ 12,000 chars, grid 8–160 x 4–90, link ≤ 17,000), tests in `tests/wall.test.mjs`. Code still only runs in the locked sandbox |

Not done: a frame-rate cap for live wallpapers (the sandbox runs at display rate; capping needs a change to `sandbox.html`, whose inline script is pinned by CSP hash). Studio remix from the gallery now also backs up your code first.

## Round 5: traffic-light scores, next button, terminal result, timeline history

- **Traffic-light scores** replace the big "50%" numbers everywhere (play view, result, versus and lesson results, stats): ASCII lamps ( ● ● ● ) with a meter. Red below 50, amber 50 to 79, green from 80 (CLEAR), glowing green at 100. Each lamp has a text label and an aria-label ("visual accuracy 100%: green, perfect"). Advent and daily rows on stats use the same colours.
- **Next button:** once a puzzle is solved, the play view keeps a `next ▶` button (and the N key): lesson → next lesson, door → next door, daily → next tier, versus → friends list. A `results` button reopens the result.
- **Terminal result:** the result opens as a CRT terminal: `$ codel submit <id>` types out, the picture decodes in, the lamps count up in their colours, then code chars / par / budget, runs and bits print line by line, then the buttons. Any key or click skips to the end; reduced motion shows the final state at once.
- **History is a horizontal timeline** in the style of the portfolio's signal section: a rail with square nodes and a coloured fill up to the chosen card, 29 cards (eras and runnable classics), a big glowing scrambled year, "i / 29" counter and a typed status line. Click, ← → / Home / End, mouse wheel, drag or swipe to move; the URL follows (`#/history/<id>`). Runnable cards have play ▶, build it, open in studio and copy. Checked at desktop and 375 px.
- Every test tab was muted (codel:v1 music=0) before driving it.
- Not checked here: the live sandboxed canvas in "play ▶" (the test browser shows the frame blank; same limit as item 5 below). Escape doesn't close the play dialog while the sandbox frame has focus; the close button does.

## Round 6: typed avatars

- Profile has a TYPE YOUR AVATAR box: up to 9 keyboard (ASCII) characters on one line, live preview in your frame and colour, "use it" (or Enter) and "reset". Free; shop avatars stay as premium presets, and equipping one switches the typed one off.
- One word filter for names and avatars: the list moved to `public/js/clean.js`, and `api/moderation.js` re-exports it, so the browser and the server filter the same words. The server also filters avatars it stores (`vs_players.avatar`).
- Shows wherever avatars show: profile, versus card, friends, league and group boards, vs links (JSON in base64, shown as text only), and now gallery comments (the comment list joins `vs_players` for the avatar; no new column). Incoming avatars from links and the server are capped and swapped for (^_^) if they fail the filter.
- Saved as `store.myAv` with `equip.avatar = 'av-own'`, both inside the existing codel:v1 save; no keys renamed.

## Launch readiness

| Area | Status |
|---|---|
| Tests | `npm test`: 37/37 pass |
| Console errors | none from the app on any page (only the expected 400s while testing bad input) |
| Security | no `innerHTML` anywhere; strict CSP (`_headers` + meta); player code in a worker / sandboxed iframe; all API input validated and rate limited; admin key compared in constant time; no secrets in the repo |
| Privacy / consent | no analytics, no cookies, no third-party requests, so no consent banner is needed. Privacy page updated |
| SEO / meta | title, description, OG + Twitter card, theme colour, manifest and icons present. og:image is an absolute github.io URL (right for the live mirror) |
| Offline | the game, studio, zen, link duels and device links work with no API. There is no service worker, so it doesn't load without a connection |
| Performance | no build step, no dependencies; ~140 KB app.js + 43 KB CSS, version-stamped for cache busting |

## Launch blockers still open

1. **The API is not deployed.** The live site is GitHub Pages with `codel-api` empty, so leaderboards, the community gallery, the feedback inbox, **versus groups/leagues/server inbox** and **short device codes** are offline there. Fix: `npm run db:create` → put the id in `wrangler.toml` → `npm run db:migrate` → set `ADMIN_KEY`, `IP_SALT`, `ALLOWED_ORIGIN` → `npm run deploy` → set the Pages URL in `<meta name="codel-api">`.
2. **Migrate the new tables** (`vs_players`, `vs_friends`, `vs_inbox`, `groups`, `group_members`, `league`, `sync`, index `results_player`, and round 3's `player_cc`, `comments`, `comment_reports`, `art_shares`, `share_log`, `accounts`) when the API goes up. National boards rely on Cloudflare's country header, so they only work once deployed: `npm run db:migrate` (all `IF NOT EXISTS`, safe to rerun).
3. Narrow `connect-src https://*.pages.dev` in `public/index.html` to the real API origin once known.
4. Privacy contact is GitHub issues only: add a private email for data requests.
5. Studio canvas needs one check in a real browser after deploy: the built-in test browser doesn't run scripts in `sandbox="allow-scripts"` frames, so the sandbox could only be checked unsandboxed here.
6. Release flow: `dev` → (user OK) → merge to `main` → GitHub Pages deploys.
