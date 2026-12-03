# Security

Found a way to break out of the code sandbox, reach the network from player code, read other players' data,
or get around moderation? Please report it privately through GitHub: **Security → Report a vulnerability**
on this repository. Please do not open a public issue for it.

## How player code is contained

- **Daily puzzles** run in a dedicated Worker (`public/js/runner.js`). Network, storage and messaging APIs are
  removed along the whole prototype chain before player code runs, and the page kills a run that takes too long.
- **Studio and gallery code** runs in `sandbox.html` inside `<iframe sandbox="allow-scripts">` (an opaque origin:
  no cookies, no storage, no access to the page), and then inside a blob Worker under a CSP with
  `connect-src 'none'`. The Worker loses `postMessage`, so a piece can only reach the page through the drawing
  API; the host forwards a fixed list of message types with clamped fields and rate-limited logs. A watchdog
  stops scripts that stop responding.
- **The API** re-scores every result from the submitted grid, validates sizes and characters, rate-limits by a
  salted IP hash, counts likes and auto-hide reports per network, and compares the admin key in constant time.
