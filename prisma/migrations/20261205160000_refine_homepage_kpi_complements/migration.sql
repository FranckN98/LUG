UPDATE "site_stats"
SET "complement_fr" = 'Sold out 3 semaines avant',
    "complement_en" = 'Sold out 3 weeks in advance',
    "complement_de" = '3 Wochen vorher ausverkauft'
WHERE "id" = 'home-kpi-editions';

UPDATE "site_stats"
SET "complement_fr" = NULL,
    "complement_en" = NULL,
    "complement_de" = NULL
WHERE "id" IN ('home-kpi-documentaries', 'home-kpi-followers');
