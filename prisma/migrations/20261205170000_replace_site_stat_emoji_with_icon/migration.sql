ALTER TABLE "site_stats" RENAME COLUMN "emoji" TO "icon";

UPDATE "site_stats"
SET "icon" = CASE "icon"
  WHEN '🎤' THEN 'mic'
  WHEN '👥' THEN 'users'
  WHEN '🤝' THEN 'handshake'
  WHEN '🎬' THEN 'clapperboard'
  WHEN '📅' THEN 'calendar'
  WHEN '🌐' THEN 'globe'
  ELSE NULL
END
WHERE "page" = 'home';
