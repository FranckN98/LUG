-- Keep the five requested categories in their public display order.
INSERT INTO "team_categories" ("id", "nameDe", "nameEn", "nameFr", "sortOrder") VALUES
  ('team-board-management', 'Leitungsteam', 'Board Management', 'Équipe dirigeante', 10),
  ('team-it', 'IT', 'IT', 'Informatique', 20),
  ('team-event-coordination', 'Eventkoordination', 'Event Coordination', 'Coordination événementielle', 30),
  ('team-marketing', 'Marketing', 'Marketing', 'Marketing', 40),
  ('team-partnerships', 'Partnerschaften', 'Partnerships', 'Partenariats', 50)
ON CONFLICT ("id") DO UPDATE SET
  "nameDe" = EXCLUDED."nameDe",
  "nameEn" = EXCLUDED."nameEn",
  "nameFr" = EXCLUDED."nameFr",
  "sortOrder" = EXCLUDED."sortOrder";

-- Remove obsolete and custom categories so the directory has exactly the requested five.
DELETE FROM "team_categories"
WHERE "id" NOT IN (
  'team-board-management',
  'team-it',
  'team-event-coordination',
  'team-marketing',
  'team-partnerships'
);

-- Rename Ange in place. If both names already exist, merge her links and any missing profile
-- details into Dani before removing the duplicate row.
DO $$
DECLARE
  ange_id TEXT;
  dani_id TEXT;
BEGIN
  SELECT "id" INTO ange_id FROM "team_members" WHERE "name" = 'Ange Wankeu';
  SELECT "id" INTO dani_id FROM "team_members" WHERE "name" = 'Dani Wankeu';

  IF ange_id IS NOT NULL AND dani_id IS NOT NULL THEN
    UPDATE "team_members" AS dani
    SET
      "roleDe" = COALESCE(NULLIF(dani."roleDe", ''), ange."roleDe"),
      "roleEn" = COALESCE(NULLIF(dani."roleEn", ''), ange."roleEn"),
      "roleFr" = COALESCE(NULLIF(dani."roleFr", ''), ange."roleFr"),
      "bioDe" = COALESCE(NULLIF(dani."bioDe", ''), ange."bioDe"),
      "bioEn" = COALESCE(NULLIF(dani."bioEn", ''), ange."bioEn"),
      "bioFr" = COALESCE(NULLIF(dani."bioFr", ''), ange."bioFr"),
      "linkedin" = COALESCE(NULLIF(dani."linkedin", ''), ange."linkedin"),
      "imageUrl" = COALESCE(NULLIF(dani."imageUrl", ''), ange."imageUrl"),
      "sortOrder" = LEAST(dani."sortOrder", ange."sortOrder")
    FROM "team_members" AS ange
    WHERE dani."id" = dani_id AND ange."id" = ange_id;

    INSERT INTO "_TeamCategoryToTeamMember" ("A", "B")
    SELECT "A", dani_id
    FROM "_TeamCategoryToTeamMember"
    WHERE "B" = ange_id
    ON CONFLICT ("A", "B") DO NOTHING;

    DELETE FROM "team_members" WHERE "id" = ange_id;
  ELSIF ange_id IS NOT NULL THEN
    UPDATE "team_members" SET "name" = 'Dani Wankeu' WHERE "id" = ange_id;
  END IF;
END $$;

-- Upsert the exact translated roles while preserving existing bios, links, and non-empty photos.
INSERT INTO "team_members" ("id", "name", "roleDe", "roleEn", "roleFr", "imageUrl", "sortOrder") VALUES
  ('team-member-franck-ngami', 'Franck Ngami', 'Präsident und Organisationsleiter', 'President & Organizational Lead', 'Président et responsable de l’organisation', '/team/core-03.png', 10),
  ('team-member-dani-wankeu', 'Dani Wankeu', 'Vizepräsidentin, Strategie und Operations / Marketingleiterin', 'Vice President, Strategy & Operations / Marketing Director', 'Vice-présidente, stratégie et opérations / Directrice marketing', '/team/core-08.png', 20),
  ('team-member-vayesma-kamte', 'Vayesma Kamte', 'Leitung Projekte und Innovation', 'Projects & Innovation Lead', 'Responsable projets et innovation', '/team/core-07.png', 30),
  ('team-member-valdo-djeumo', 'Valdo Djeumo', 'Visueller Storyteller', 'Visual Storyteller', 'Créateur de contenus visuels', '/team/core-06.png', 40),
  ('team-member-ryan-curtis-doumbeu', 'Ryan Curtis Doumbeu', 'Verantwortlicher für IT und Finanzen', 'IT & Finance Lead', 'Responsable IT et finances', '/team/core-02.png', 50),
  ('team-member-nelly-ateba', 'Nelly Ateba', 'Generalsekretärin und Eventkoordinatorin', 'General Secretary & Event Coordinator', 'Secrétaire générale et coordinatrice événementielle', '/team/core-04.png', 60),
  ('team-member-sonia-nguembou', 'Sonia Nguembou', 'Eventkoordinatorin', 'Event Coordinator', 'Coordinatrice événementielle', '/team/core-01.png', 70),
  ('team-member-sharone-binyom', 'Sharone Binyom', 'Videograf', 'Videographer', 'Vidéaste', '/team/core-01.png', 80),
  ('team-member-armelle-nechi', 'Armelle Nechi', 'Kommunikation und Content', 'Communications & Content', 'Communication et contenu', '/team/core-01.png', 90),
  ('team-member-tsague-serena-noumedem', 'Tsague Serena Noumedem', 'Kommunikation und Content', 'Communications & Content', 'Communication et contenu', '/team/core-01.png', 100),
  ('team-member-florent-ateba', 'Florent Ateba', 'Grafikdesigner', 'Graphic Designer', 'Graphiste', '/team/core-01.png', 110),
  ('team-member-daniela-tcheinwo', 'Daniela Tcheinwo', 'Partnerschaftsmanagerin', 'Partnerships Manager', 'Responsable des partenariats', '/team/core-01.png', 120)
ON CONFLICT ("name") DO UPDATE SET
  "roleDe" = EXCLUDED."roleDe",
  "roleEn" = EXCLUDED."roleEn",
  "roleFr" = EXCLUDED."roleFr",
  "imageUrl" = CASE
    WHEN team_members."imageUrl" IS NULL OR team_members."imageUrl" = '' THEN EXCLUDED."imageUrl"
    ELSE team_members."imageUrl"
  END,
  "sortOrder" = EXCLUDED."sortOrder";

-- Replace category assignments for the requested people with the exact intentional overlaps.
DELETE FROM "_TeamCategoryToTeamMember"
WHERE "B" IN (
  SELECT "id" FROM "team_members"
  WHERE "name" IN (
    'Franck Ngami', 'Dani Wankeu', 'Vayesma Kamte', 'Valdo Djeumo', 'Ryan Curtis Doumbeu',
    'Nelly Ateba', 'Sonia Nguembou', 'Sharone Binyom', 'Armelle Nechi',
    'Tsague Serena Noumedem', 'Florent Ateba', 'Daniela Tcheinwo'
  )
);

INSERT INTO "_TeamCategoryToTeamMember" ("A", "B")
SELECT category_map."categoryId", member."id"
FROM (VALUES
  ('team-board-management', 'Franck Ngami'),
  ('team-board-management', 'Dani Wankeu'),
  ('team-board-management', 'Vayesma Kamte'),
  ('team-board-management', 'Valdo Djeumo'),
  ('team-board-management', 'Ryan Curtis Doumbeu'),
  ('team-it', 'Franck Ngami'),
  ('team-it', 'Ryan Curtis Doumbeu'),
  ('team-event-coordination', 'Nelly Ateba'),
  ('team-event-coordination', 'Sonia Nguembou'),
  ('team-marketing', 'Dani Wankeu'),
  ('team-marketing', 'Sharone Binyom'),
  ('team-marketing', 'Armelle Nechi'),
  ('team-marketing', 'Valdo Djeumo'),
  ('team-marketing', 'Tsague Serena Noumedem'),
  ('team-marketing', 'Florent Ateba'),
  ('team-partnerships', 'Franck Ngami'),
  ('team-partnerships', 'Daniela Tcheinwo')
) AS category_map("categoryId", "memberName")
JOIN "team_members" AS member ON member."name" = category_map."memberName"
ON CONFLICT ("A", "B") DO NOTHING;
