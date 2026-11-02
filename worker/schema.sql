-- Apply locally:  npx wrangler d1 execute kanade-db --file=schema.sql
-- Apply remotely: npx wrangler d1 execute kanade-db --file=schema.sql --remote

CREATE TABLE IF NOT EXISTS events (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  slug             TEXT    NOT NULL UNIQUE,
  source           TEXT    NOT NULL DEFAULT 'bot',

  title            TEXT    NOT NULL,
  date             TEXT    NOT NULL,
  time             TEXT    NOT NULL,
  end_time         TEXT,
  venue            TEXT    NOT NULL DEFAULT '',
  world            TEXT    NOT NULL DEFAULT '',
  description      TEXT    NOT NULL DEFAULT '',

  full_description TEXT,
  ticket_link      TEXT,
  twitter_link     TEXT,
  stream_link      TEXT,
  banner_image     TEXT,
  banner_position  TEXT,
  poster_image     TEXT,
  member_ids       TEXT,
  tags             TEXT,
  screenshots      TEXT,

  discord_event_id INTEGER,
  discord_event_ref TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS events_discord_event_ref ON events(discord_event_ref);

CREATE TRIGGER IF NOT EXISTS events_updated_at
AFTER UPDATE ON events
FOR EACH ROW BEGIN
  UPDATE events SET updated_at = datetime('now') WHERE id = OLD.id;
END;
