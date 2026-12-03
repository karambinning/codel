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
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS art_new ON art (hidden, id);
CREATE INDEX IF NOT EXISTS art_top ON art (hidden, created, likes);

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
