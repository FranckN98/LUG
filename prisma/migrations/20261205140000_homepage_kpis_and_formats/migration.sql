ALTER TABLE "site_stats"
  ADD COLUMN "complement_de" TEXT,
  ADD COLUMN "complement_en" TEXT,
  ADD COLUMN "complement_fr" TEXT;

-- Replace the previous home KPI set with the six approved figures. Blog statistics remain untouched.
DELETE FROM "site_stats" WHERE "page" = 'home';

INSERT INTO "site_stats" (
  "id", "page", "labelDe", "labelEn", "labelFr",
  "complement_de", "complement_en", "complement_fr",
  "valueNumber", "suffix", "valueText", "displayOrder", "isActive", "updated_at"
) VALUES
  ('home-kpi-speakers', 'home', 'Eingeladene Speaker', 'Guest speakers', 'Intervenants invités', NULL, NULL, NULL, 45, '', NULL, 0, TRUE, CURRENT_TIMESTAMP),
  ('home-kpi-participants', 'home', 'Versammelte Teilnehmende', 'Participants gathered', 'Participants réunis', NULL, NULL, NULL, 50, '', NULL, 1, TRUE, CURRENT_TIMESTAMP),
  ('home-kpi-partners', 'home', 'Mobilisierte Partner', 'Partners mobilised', 'Partenaires mobilisés', NULL, NULL, NULL, 20, '', NULL, 2, TRUE, CURRENT_TIMESTAMP),
  ('home-kpi-documentaries', 'home', 'Produzierte Dokumentationen', 'Documentaries produced', 'Documentaires réalisés', 'Unternehmertum und Business', 'Entrepreneurship and business', 'Entrepreneuriat et business', 4, '', NULL, 3, TRUE, CURRENT_TIMESTAMP),
  ('home-kpi-editions', 'home', 'Ausgaben', 'Editions', 'Éditions', 'Vor jeder Veranstaltung abgeschlossen', 'Completed before each event', 'Complètes avant chaque événement', 2, '', NULL, 4, TRUE, CURRENT_TIMESTAMP),
  ('home-kpi-followers', 'home', 'Follower insgesamt', 'Total followers', 'Abonnés cumulés', 'Auf unseren verschiedenen Netzwerken', 'Across our different social networks', 'Sur nos différents réseaux', 7500, '', NULL, 5, TRUE, CURRENT_TIMESTAMP);

CREATE TABLE "home_formats_contents" (
  "id" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "subtitle" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "home_formats_contents_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "home_formats_contents_locale_key" ON "home_formats_contents"("locale");

CREATE TABLE "home_format_cards" (
  "id" TEXT NOT NULL,
  "slot" INTEGER NOT NULL,
  "titleDe" TEXT NOT NULL,
  "titleEn" TEXT NOT NULL,
  "titleFr" TEXT NOT NULL,
  "subtitleDe" TEXT NOT NULL,
  "subtitleEn" TEXT NOT NULL,
  "subtitleFr" TEXT NOT NULL,
  "descriptionDe" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL,
  "descriptionFr" TEXT NOT NULL,
  "image_url" TEXT NOT NULL DEFAULT '',
  "focal_point_x" INTEGER NOT NULL DEFAULT 50,
  "focal_point_y" INTEGER NOT NULL DEFAULT 50,
  "alt_text_de" TEXT NOT NULL DEFAULT '',
  "alt_text_en" TEXT NOT NULL DEFAULT '',
  "alt_text_fr" TEXT NOT NULL DEFAULT '',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "home_format_cards_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "home_format_cards_slot_key" ON "home_format_cards"("slot");

INSERT INTO "home_formats_contents" ("id", "locale", "title", "subtitle") VALUES
  ('home-formats-de', 'de', 'Drei Formate, um ins Handeln zu kommen', 'Begegnungen, Entwicklungswege und Austausch für den nächsten Schritt in Karriere und eigenen Projekten.'),
  ('home-formats-en', 'en', 'Three formats to take action', 'Meet-ups, journeys and conversations to move forward in your career and projects.'),
  ('home-formats-fr', 'fr', 'Trois formats pour passer à l’action', 'Des rencontres, des parcours et des échanges pour avancer dans sa carrière et ses projets.');

INSERT INTO "home_format_cards" (
  "id", "slot", "titleDe", "titleEn", "titleFr", "subtitleDe", "subtitleEn", "subtitleFr",
  "descriptionDe", "descriptionEn", "descriptionFr", "image_url", "focal_point_x", "focal_point_y",
  "alt_text_de", "alt_text_en", "alt_text_fr"
) VALUES
  (
    'home-format-conference', 0,
    'Die große Jahreskonferenz', 'The Annual Conference', 'La grande conférence annuelle',
    'Inspirierende Wege, Begegnungen, die Türen öffnen.', 'Inspiring journeys, encounters that open doors.', 'Des parcours inspirants, des rencontres qui ouvrent des portes.',
    'Wir bringen Persönlichkeiten aus afrikanischen Diasporas und anderen Lebenswelten zusammen, damit sie ihre beruflichen und unternehmerischen Wege teilen, junge Menschen inspirieren und wertvolle Kontakte schaffen.',
    'We bring together inspiring people from African diasporas and other backgrounds to share their professional and entrepreneurial journeys, inspire young people and create meaningful connections.',
    'Nous réunissons des personnalités des diasporas africaines et d’autres horizons pour partager leurs parcours professionnels et entrepreneuriaux, inspirer les jeunes et créer des connexions utiles.',
    '', 50, 50, '', '', ''
  ),
  (
    'home-format-tour', 1,
    'Business and Career Tour', 'Business and Career Tour', 'Business and Career Tour',
    'Menschen kennenlernen, die Unternehmen gründen und ihre Karriere gestalten.', 'Meet people building businesses and shaping their careers.', 'À la rencontre de celles et ceux qui entreprennent et construisent leur carrière.',
    'Dokumentationen und Begegnungen geben Einblicke in den Alltag von Unternehmer:innen und Berufstätigen. Entdecke ihre Entscheidungen, Herausforderungen und die Etappen ihres Erfolgs.',
    'Documentaries and meet-ups introduce entrepreneurs and professionals, their daily work, and the choices, challenges and milestones behind their success.',
    'Des documentaires et des rencontres pour découvrir des entrepreneurs et des professionnels, explorer leur quotidien et comprendre les choix, les défis et les étapes de leur réussite.',
    '', 50, 50, '', '', ''
  ),
  (
    'home-format-interactive', 2,
    'Interaktive Formate', 'Interactive Formats', 'Les formats interactifs',
    'Austauschen, lernen und ins Handeln kommen.', 'Exchange ideas, learn and take action.', 'Échanger, apprendre et passer à l’action.',
    'Workshops und partizipative Gespräche vertiefen Wissen, bringen unterschiedliche Ideen zusammen und stärken Kompetenzen für Karriere und eigene Projekte.',
    'Workshops and participatory conversations deepen knowledge, test ideas and build practical skills for careers and personal projects.',
    'Des ateliers et des échanges participatifs pour approfondir ses connaissances, confronter ses idées et développer des compétences utiles à sa carrière et à ses projets.',
    '', 50, 50, '', '', ''
  );
