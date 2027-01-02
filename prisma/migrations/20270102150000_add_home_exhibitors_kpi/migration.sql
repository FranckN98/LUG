INSERT INTO "site_stats" (
  "id", "page", "labelDe", "labelEn", "labelFr", "icon",
  "valueNumber", "suffix", "valueText", "displayOrder", "isActive", "updated_at"
)
SELECT
  'home-kpi-exhibitors-2026', 'home', 'Aussteller', 'Exhibitors', 'Exposants', 'storefront',
  40, '', NULL, 6, TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1
  FROM "site_stats"
  WHERE "page" = 'home'
    AND (
      LOWER("labelEn") IN ('exhibitor', 'exhibitors')
      OR LOWER("labelFr") IN ('exposant', 'exposants')
      OR LOWER("labelDe") IN ('aussteller')
    )
);
