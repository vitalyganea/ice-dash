-- Ice Dasher's one Freeride board, Android and iPhone together (1.3.5).
-- One row a player. A player is "a:<Play Games player id>" or
-- "i:<Game Center team player id>", proven at /v1/auth.
-- The day is UTC (2026-11-23), the week starts on Monday, UTC.
CREATE TABLE IF NOT EXISTS players (
  id        TEXT PRIMARY KEY,
  plat      TEXT    NOT NULL,             -- 'android' | 'ios'
  name      TEXT    NOT NULL DEFAULT '',
  card      TEXT    NOT NULL DEFAULT '',  -- the profile card, base 36 (skins.js profileTag)
  card_t    INTEGER NOT NULL DEFAULT 0,   -- when the card last changed, ms
  best      INTEGER NOT NULL DEFAULT 0,   -- best of all time
  best_t    INTEGER NOT NULL DEFAULT 0,
  day       TEXT    NOT NULL DEFAULT '',  -- the day day_best belongs to
  day_best  INTEGER NOT NULL DEFAULT 0,
  week      TEXT    NOT NULL DEFAULT '',  -- the Monday week_best belongs to
  week_best INTEGER NOT NULL DEFAULT 0,
  last_t    INTEGER NOT NULL DEFAULT 0,   -- the last score taken, ms (a few seconds between)
  imported  INTEGER NOT NULL DEFAULT 0,   -- 1 once the save's old best came in
  -- 1: off every board and the cards, scores taken without a word and kept
  -- out (admin.mjs ban; the owner, 23 Nov 2026). On the live database it
  -- came with ALTER TABLE players ADD COLUMN banned INTEGER NOT NULL DEFAULT 0
  banned    INTEGER NOT NULL DEFAULT 0,
  -- every tap of the player's, all their life (1.3.13; save.totTaps), shown
  -- on their card. On the live database it came with
  -- ALTER TABLE players ADD COLUMN taps INTEGER NOT NULL DEFAULT 0
  taps      INTEGER NOT NULL DEFAULT 0,
  -- how the player's economy stands (1.3.14; ui.js PLAT.boardStats), JSON of
  -- whole numbers, the last sent; read only with admin.mjs stats. On the
  -- live database it came with
  -- ALTER TABLE players ADD COLUMN stats TEXT NOT NULL DEFAULT '' and
  -- ALTER TABLE players ADD COLUMN stats_t INTEGER NOT NULL DEFAULT 0
  stats     TEXT    NOT NULL DEFAULT '',
  stats_t   INTEGER NOT NULL DEFAULT 0,
  -- the season (1.3.20): the month season_best belongs to (2027 * 12 + 0
  -- for January 2027, Season 1), and when it was made; badge: the season
  -- badge on the player's card, "season:place:players" ('' for none).
  -- On the live database they come with migrate-1320.sql
  season      INTEGER NOT NULL DEFAULT 0,
  season_best INTEGER NOT NULL DEFAULT 0,
  season_t    INTEGER NOT NULL DEFAULT 0,
  badge       TEXT    NOT NULL DEFAULT '',
  created   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS players_best ON players (best DESC, best_t);
CREATE INDEX IF NOT EXISTS players_day  ON players (day, day_best DESC, best_t);
CREATE INDEX IF NOT EXISTS players_week ON players (week, week_best DESC, best_t);
CREATE INDEX IF NOT EXISTS players_card ON players (card_t DESC);
CREATE INDEX IF NOT EXISTS players_season ON players (season, season_best DESC, season_t);

-- A season's board once the month is over (1.3.20): every player on it
-- with their place, made once by the server (index.js closeSeasons). A
-- place is a badge the player may show on their card.
CREATE TABLE IF NOT EXISTS season_results (
  season INTEGER NOT NULL,
  id     TEXT    NOT NULL,
  place  INTEGER NOT NULL,
  score  INTEGER NOT NULL,
  PRIMARY KEY (season, id)
);
CREATE INDEX IF NOT EXISTS season_results_id ON season_results (id, season DESC);
-- the seasons closed, with how many players were on each board
CREATE TABLE IF NOT EXISTS seasons (
  season  INTEGER PRIMARY KEY,
  players INTEGER NOT NULL,
  closed  INTEGER NOT NULL
);

-- The transfer code (1.3.15): a save on its way from one phone to another,
-- Android to iPhone or back. The code is the key (7 characters, kept
-- without its dash); a row lives 24 hours (until, ms), is read at most ten
-- times (takes) and goes once the other phone has taken the save in.
-- Rows past their time are cleared whenever a new code is made.
CREATE TABLE IF NOT EXISTS transfers (
  code    TEXT PRIMARY KEY,
  data    TEXT    NOT NULL,
  created INTEGER NOT NULL,
  until   INTEGER NOT NULL,
  takes   INTEGER NOT NULL DEFAULT 0
);
