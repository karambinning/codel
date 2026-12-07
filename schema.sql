-- Codel database (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS results (
  puzzle  TEXT    NOT NULL,
  player  TEXT    NOT NULL,          -- random anonymous id from the browser, no personal data
  pct     INTEGER NOT NULL,
  runs    INTEGER NOT NULL,
  chars   INTEGER NOT NULL DEFAULT 0,
  nick    TEXT    NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  PRIMARY KEY (puzzle, player)
);
CREATE INDEX IF NOT EXISTS results_board ON results (puzzle, pct, chars);

CREATE TABLE IF NOT EXISTS art (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  player  TEXT    NOT NULL,
  nick    TEXT    NOT NULL,
  title   TEXT    NOT NULL,
  w       INTEGER NOT NULL,
  h       INTEGER NOT NULL,
  output  TEXT    NOT NULL,
  code    TEXT    NOT NULL,
  ip      TEXT    NOT NULL DEFAULT '',   -- salted hash, used only for rate limits
  likes   INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  hidden  INTEGER NOT NULL DEFAULT 0,
  week    TEXT    NOT NULL DEFAULT '',   -- weekly challenge entry, e.g. 2026-W49 ('' = not entered)
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS art_new ON art (hidden, id);
CREATE INDEX IF NOT EXISTS art_top ON art (hidden, created, likes);
CREATE INDEX IF NOT EXISTS art_week ON art (week, hidden, likes);

CREATE TABLE IF NOT EXISTS likes (
  art    INTEGER NOT NULL,
  player TEXT    NOT NULL,
  ip     TEXT    NOT NULL DEFAULT '',   -- salted hash: one like per network
  PRIMARY KEY (art, player)
);
CREATE INDEX IF NOT EXISTS likes_ip ON likes (art, ip);

CREATE TABLE IF NOT EXISTS reports (
  art     INTEGER NOT NULL,
  player  TEXT    NOT NULL,
  reason  TEXT    NOT NULL DEFAULT '',
  ip      TEXT    NOT NULL DEFAULT '',  -- salted hash: auto-hide counts distinct networks
  created INTEGER NOT NULL,
  PRIMARY KEY (art, player)
);

CREATE TABLE IF NOT EXISTS rl (
  k     TEXT PRIMARY KEY,
  n     INTEGER NOT NULL,
  reset INTEGER NOT NULL
);

-- One row per anonymous player: daily streaks for the leaderboard. Only puzzles played on their own day count.
CREATE TABLE IF NOT EXISTS players (
  player   TEXT    PRIMARY KEY,
  nick     TEXT    NOT NULL DEFAULT '',
  last_day TEXT    NOT NULL DEFAULT '',  -- last puzzle date that counted (yyyy-mm-dd)
  streak   INTEGER NOT NULL DEFAULT 0,
  best     INTEGER NOT NULL DEFAULT 0,
  plays    INTEGER NOT NULL DEFAULT 0,
  perfect  INTEGER NOT NULL DEFAULT 0,
  updated  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS players_streak ON players (last_day, streak);
CREATE INDEX IF NOT EXISTS players_perfect ON players (perfect);

-- Player feedback: ideas, bugs, requests. Read with GET /api/admin/feedback (x-admin-key).
CREATE TABLE IF NOT EXISTS feedback (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  player  TEXT    NOT NULL,
  kind    TEXT    NOT NULL DEFAULT 'idea',
  text    TEXT    NOT NULL,
  contact TEXT    NOT NULL DEFAULT '',
  page    TEXT    NOT NULL DEFAULT '',
  ip      TEXT    NOT NULL DEFAULT '',
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created);

-- ---------- Versus online ----------
-- Public profile behind a friend id. `player` is the private id that proves who owns the friend id.
CREATE TABLE IF NOT EXISTS vs_players (
  fid    TEXT PRIMARY KEY,
  player TEXT NOT NULL,
  nick   TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  seen   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS vs_players_player ON vs_players (player);

CREATE TABLE IF NOT EXISTS vs_friends (
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  t INTEGER NOT NULL,
  PRIMARY KEY (a, b)
);

-- Challenges, pictures and nudges between friends and group mates. Only the newest 60 per player are kept.
CREATE TABLE IF NOT EXISTS vs_inbox (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  to_fid   TEXT NOT NULL,
  from_fid TEXT NOT NULL,
  kind     TEXT NOT NULL,
  body     TEXT NOT NULL DEFAULT '{}',
  created  INTEGER NOT NULL,
  read     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS vs_inbox_to ON vs_inbox (to_fid, id);

CREATE TABLE IF NOT EXISTS groups (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  code    TEXT NOT NULL UNIQUE,
  name    TEXT NOT NULL,
  owner   TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS group_members (
  gid    INTEGER NOT NULL,
  fid    TEXT NOT NULL,
  role   TEXT NOT NULL DEFAULT 'member',
  joined INTEGER NOT NULL,
  PRIMARY KEY (gid, fid)
);
CREATE INDEX IF NOT EXISTS group_members_fid ON group_members (fid);

-- Weekly leagues: cohorts of up to 30 per tier. Points come from the results table for that week.
CREATE TABLE IF NOT EXISTS league (
  week   TEXT NOT NULL,      -- monday (UTC) yyyy-mm-dd
  fid    TEXT NOT NULL,
  tier   INTEGER NOT NULL,
  cohort INTEGER NOT NULL,
  joined INTEGER NOT NULL,
  PRIMARY KEY (week, fid)
);
CREATE INDEX IF NOT EXISTS league_cohort ON league (week, tier, cohort);
CREATE INDEX IF NOT EXISTS results_player ON results (player, created);

-- Device sync: a short code that restores a profile on another device. Kept 30 days, one per player.
CREATE TABLE IF NOT EXISTS sync (
  code    TEXT PRIMARY KEY,
  player  TEXT NOT NULL,
  blob    TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sync_player ON sync (player);

-- National leaderboards: only the 2-letter country of a player's latest result.
CREATE TABLE IF NOT EXISTS player_cc (
  player  TEXT PRIMARY KEY,
  cc      TEXT NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS player_cc_cc ON player_cc (cc);

-- Gallery comments, comment reports (auto-hide from distinct networks) and share counts.
CREATE TABLE IF NOT EXISTS comments (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  art     INTEGER NOT NULL,
  player  TEXT    NOT NULL,
  nick    TEXT    NOT NULL DEFAULT 'anon',
  text    TEXT    NOT NULL,
  ip      TEXT    NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  reports INTEGER NOT NULL DEFAULT 0,
  hidden  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS comments_art ON comments (art, id);
CREATE TABLE IF NOT EXISTS comment_reports (
  comment INTEGER NOT NULL,
  ip      TEXT    NOT NULL,
  PRIMARY KEY (comment, ip)
);
CREATE TABLE IF NOT EXISTS art_shares (
  art INTEGER PRIMARY KEY,
  n   INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS share_log (
  art    INTEGER NOT NULL,
  player TEXT    NOT NULL,
  PRIMARY KEY (art, player)
);

-- Accounts: a unique name + a secret phrase (only a salted PBKDF2 hash is kept). blob = the latest compressed profile.
CREATE TABLE IF NOT EXISTS accounts (
  handle  TEXT PRIMARY KEY,   -- lower-case name
  name    TEXT NOT NULL,      -- as typed
  salt    TEXT NOT NULL,
  hash    TEXT NOT NULL,
  player  TEXT NOT NULL UNIQUE,
  fid     TEXT NOT NULL,
  blob    TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
