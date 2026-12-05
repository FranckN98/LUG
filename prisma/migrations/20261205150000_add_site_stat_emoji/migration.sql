ALTER TABLE "site_stats" ADD COLUMN "emoji" TEXT;

UPDATE "site_stats"
SET "emoji" = CASE "id"
  WHEN 'home-kpi-speakers' THEN '🎤'
  WHEN 'home-kpi-participants' THEN '👥'
  WHEN 'home-kpi-partners' THEN '🤝'
  WHEN 'home-kpi-documentaries' THEN '🎬'
  WHEN 'home-kpi-editions' THEN '📅'
  WHEN 'home-kpi-followers' THEN '🌐'
  ELSE NULL
END
WHERE "page" = 'home';
