WITH exhibitors AS (
  SELECT "id"
  FROM "site_stats"
  WHERE "page" = 'home'
    AND (
      LOWER("labelEn") LIKE '%exhibit%'
      OR LOWER("labelFr") LIKE '%exposant%'
      OR LOWER("labelDe") LIKE '%aussteller%'
    )
)
UPDATE "site_stats"
SET "valueNumber" = 35
WHERE "id" IN (SELECT "id" FROM exhibitors);

WITH ordered AS (
  SELECT
    "id",
    (ROW_NUMBER() OVER (
      ORDER BY
        "valueNumber" ASC NULLS LAST,
        CASE
          WHEN LOWER("labelEn") LIKE '%exhibit%'
            OR LOWER("labelFr") LIKE '%exposant%'
            OR LOWER("labelDe") LIKE '%aussteller%'
          THEN 0
          ELSE 1
        END,
        "created_at" ASC,
        "id" ASC
    ) - 1)::INTEGER AS new_order
  FROM "site_stats"
  WHERE "page" = 'home'
)
UPDATE "site_stats" AS stats
SET "displayOrder" = ordered.new_order
FROM ordered
WHERE stats."id" = ordered."id";
