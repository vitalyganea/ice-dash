-- The seasons (1.3.20) on the live database, once, before the new server
-- goes up: npx wrangler d1 execute icedasher-board --remote --file migrate-1320.sql
-- Nothing here touches what is there: four columns more, two tables more.
ALTER TABLE players ADD COLUMN season INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN season_best INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN season_t INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN badge TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS players_season ON players (season, season_best DESC, season_t);
CREATE TABLE IF NOT EXISTS season_results (
  season INTEGER NOT NULL,
  id     TEXT    NOT NULL,
  place  INTEGER NOT NULL,
  score  INTEGER NOT NULL,
  PRIMARY KEY (season, id)
);
CREATE INDEX IF NOT EXISTS season_results_id ON season_results (id, season DESC);
CREATE TABLE IF NOT EXISTS seasons (
  season  INTEGER PRIMARY KEY,
  players INTEGER NOT NULL,
  closed  INTEGER NOT NULL
);
