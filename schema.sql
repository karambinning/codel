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
