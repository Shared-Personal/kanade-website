-- Discord snowflakes exceed JavaScript's safe integer range, so the bot sends
-- them as strings and they are stored as TEXT. The old numeric discord_event_id
-- column stays for history but is no longer written.
-- Apply remotely: npx wrangler d1 execute kanade-db --file=migrations/0001_discord_event_ref.sql --remote
ALTER TABLE events ADD COLUMN discord_event_ref TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS events_discord_event_ref ON events(discord_event_ref);
