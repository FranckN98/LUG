ALTER TABLE "who_we_are_contents"
  ADD COLUMN "vision_statement" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "vision_tagline" TEXT NOT NULL DEFAULT '';

UPDATE "who_we_are_contents"
SET "vision_statement" = CASE "locale"
  WHEN 'en' THEN 'Our vision is to build a community in Germany where the true measure of our success lies in the opportunities we create, the people we empower to surpass us, and the generations they inspire to go even further.'
  WHEN 'fr' THEN 'Notre vision est de bâtir en Allemagne une communauté où la véritable mesure de notre réussite se trouve dans les possibilités que nous créons, les personnes que nous accompagnons pour qu’elles nous dépassent et les générations qu’elles inspirent à aller encore plus loin.'
  ELSE 'Unsere Vision ist eine Gemeinschaft in Deutschland, in der sich wahrer Erfolg an den Chancen misst, die wir schaffen, an den Menschen, denen wir ermöglichen, uns zu übertreffen, und an den Generationen, die sie inspirieren, noch weiterzugehen.'
END,
"vision_tagline" = CASE "locale"
  WHEN 'en' THEN 'Great success creates great successors.'
  WHEN 'fr' THEN 'Les grandes réussites créent de grands successeurs.'
  ELSE 'Großer Erfolg schafft große Nachfolgerinnen und Nachfolger.'
END;