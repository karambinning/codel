# Research: Krillion, item shops, and what Codel takes from them

Branch `dev`, 7 December 2026. Written for the item 4 (shop) and item 7 (research) requests.
Nothing here is copied: these are lessons about feel and structure, applied in Codel's own terminal style.

## 1. Krillion (krillion.io)

Played in the built-in browser (non-essential cookies declined), 2 of 7 prompts.
Sources: krillion.io itself, plus write-ups on aiidelist.com, mobilesyrup.com, dexerto.com and a straightdope.com forum thread.

**What it is.** A daily word game about naming the *least common* answer. 7 prompts a day, 25 seconds each, the same prompts for everyone, one dive a day. Answers score by rarity tier (10 / 15 / 30 / 60 / 85 / 100 points). Each point is 10 m of depth, and about 700 points reaches the trench.

**What makes it feel good**

| Lesson | What Krillion does | Why it works |
|---|---|---|
| Zero-friction start | No account. "How to play" is 6 short lines on the start screen, then a 3-second countdown | You are playing within seconds; nothing to learn first |
| One theme, everywhere | Pixel ocean: the score is *depth*, the mascot says "blub!", and tier lines are named sea zones | Every number means something inside the world |
| The reveal is the reward | Your answer sinks past named tier lines before the score appears | A score becomes a little moment of suspense, every prompt |
| Real-world anchors | Depth markers carry facts (deepest scuba dive 332 m, Titanic 3,800 m) | Progress feels big and concrete, and quietly teaches |
| Human verdicts | Short lines like "Genuinely uncommon. Nice pull." | Feedback in a voice, not a number |
| Ritual + identity | A numbered dive (#145), one a day, the same for everyone | People compare the *same* thing, which is what makes sharing work |
| Percentile at the end | "you beat N% of divers" | You don't need to be #1 to feel good |
| Social layer | "Puffer Party" multiplayer with a live player count | Shows the game is alive |
| Extra modes | Archive, themed packs, unlimited, a cosmetic wardrobe | Depth for fans without cluttering the daily |
| Light monetisation | Ads, $5 to remove them | Never pay-to-win |

**What players criticise.** Uneven answer checking, an autocorrect exploit, and panic from the timer. The lesson for us: make the checking fair, and let people opt out of time pressure.

## 2. Item shops: what makes them work, and what makes items rare

Main reference: the Fortnite item shop and similar cosmetic shops (Rocket League, Apex, Valorant night market).

1. **Daily rotation on a clock.** The shop changes at the same hour every day, with a visible countdown. Opening the game to "check the shop" becomes a habit even on days you buy nothing.
2. **Rarity tiers you can read at a glance.** Colour and a word (rare / epic / legendary) tell you value before price does.
3. **Scarcity through absence, not price.** An item feels valuable because you *can't* get it most days. Shops track "last seen N days ago", and a return after a long absence is an event in itself.
4. **Items that never come back.** Renegade Raider (Fortnite Season 1, 2017) was a level-locked shop skin. It was barely sold, few players owned it, and it never returned. It became a status symbol because owning it proves *when you were there*. The value is history, not looks.
5. **Exclusive dated drops.** One-day items tied to an event (a season launch, a holiday, a collab). The date is part of the item.
6. **Vaulting.** Removing items from rotation (temporarily or forever) keeps the catalogue fresh and gives returns some weight.
7. **Timing drops with posts and events.** Drops land on the same day as a news post, social post, or in-game event, so the drop *is* the news.
8. **Teasers.** "Something drops tomorrow" (a silhouette or mystery box) brings people back the next day.
9. **No pay-to-win.** Cosmetic only, and the base game is complete without the shop. Players defend shops that only sell flair and resent ones that gate progress.

## 3. What was built in Codel

### Shop (point 4): "we don't want to lock things"

- **Progress never needs the shop.** Every item under 100 bits (61 items: all the common avatars, colours, frames, titles, themes, songs and zen looks) is now **free for everyone**, and anyone who bought one gets those bits back (refunded inside `wallet()`). Modes and levels have never been sold.
- **The shop sells rare things only:** rare (100+), epic (200+), legendary (400+), plus a new **exclusive** tier.
- **Bigger daily shop:** 2 featured (one legendary, one epic) + 10 daily, at least one of each item type where possible, one item at 40% off. **Nothing that was on sale yesterday comes straight back**, so every day really is new stock.
- **Exclusive drops:** 21 dated one-day items, one for every advent day from 7 to 25 December, plus New Year's Eve and New Year's Day. Each is on sale for its day only and **never returns**. The date is printed on the item for good ("vaulted · was 12 dec"), the Renegade Raider lesson. Examples: snowflake avatar (today), reindeer, tinsel frame, "codel og 2026" title on Christmas Day, "first coder of 2027" on 1 January.
- **Value signals on every card:** "✦ new: first time in the shop", "back after N days", "last seen N days ago", and "exclusive · today only · never returns".
- **Teaser:** a NEXT DROP mystery card shows what *type* of item drops next and on which date, but not the item.
- **Catalogue kept,** with drop states: "drops 16 dec · one day only" before, "vaulted · was 7 dec" after, "✓ free for everyone" on starter items, and "in the shop 9 dec" for regular stock.
- **Suggestion for posts:** each drop date is a ready-made news post and social post ("today's drop: tinsel frame, gone at midnight"). Pair it with the advent door of the day.

### Krillion lessons applied across Codel

| Lesson | Applied (built) | Next step (not built) |
|---|---|---|
| Zero-friction start | No account needed anywhere. Accounts are optional: a name plus a typed secret, only to carry you between devices | A 3-line "how to play" on the first visit to the daily |
| Ritual + identity | Daily puzzles and advent doors are the same for everyone; exclusive drops are dated like a dive number | Show a puzzle number ("codel #42") on the share card |
| Social proof | Leaderboards (global / friends / national), gallery likes, comments, shares, and comment notifications in the versus inbox | Live "N coding today" count on the home screen (needs the API) |
| Percentile, not just rank | The leaderboard shows your rank and points even when you're far down | "You beat N% of today's coders" on the result dialog |
| Reveal as reward | — | Reveal the result line by line before the score |
| Human verdicts | — | Short verdict lines by score band on the result dialog |
| Light, fair monetisation | Shop is cosmetic only, earned with bits, common items free | — |
| Depth for fans | Studio Code Book (every function, recipes, snippets), catalogue, archive of doors | Themed puzzle packs |
| Fair checking (their weak spot) | Codel scores by exact output match, so nothing to exploit | — |
| Opt out of pressure | Codel has no timers; zen mode is free | — |
