CREATE TABLE "who_we_are_contents" (
  "id" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "hero_watermark" TEXT NOT NULL,
  "hero_eyebrow" TEXT NOT NULL,
  "hero_lead" TEXT NOT NULL,
  "all_categories_label" TEXT NOT NULL,
  "team_filter_label" TEXT NOT NULL,
  "story_heading" TEXT NOT NULL,
  "story_watermark" TEXT NOT NULL,
  "story_left_first" TEXT NOT NULL,
  "story_left_second" TEXT NOT NULL,
  "story_highlight" TEXT NOT NULL,
  "story_right_first" TEXT NOT NULL,
  "story_right_second" TEXT NOT NULL,
  "vision_heading" TEXT NOT NULL,
  "vision_lead" TEXT NOT NULL,
  "vision_emphasis_one" TEXT NOT NULL,
  "vision_middle" TEXT NOT NULL,
  "vision_emphasis_two" TEXT NOT NULL,
  "vision_ending" TEXT NOT NULL,
  "cta_eyebrow" TEXT NOT NULL,
  "cta_heading" TEXT NOT NULL,
  "cta_contact_label" TEXT NOT NULL,
  "cta_membership_label" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "who_we_are_contents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "who_we_are_contents_locale_key" ON "who_we_are_contents"("locale");

INSERT INTO "who_we_are_contents" (
  "id", "locale", "title", "hero_watermark", "hero_eyebrow", "hero_lead",
  "all_categories_label", "team_filter_label", "story_heading", "story_watermark",
  "story_left_first", "story_left_second", "story_highlight", "story_right_first",
  "story_right_second", "vision_heading", "vision_lead", "vision_emphasis_one",
  "vision_middle", "vision_emphasis_two", "vision_ending", "cta_eyebrow",
  "cta_heading", "cta_contact_label", "cta_membership_label"
) VALUES
  (
    'who-we-are-de', 'de', 'Über uns', 'TEAM', 'Lernen Sie das Team kennen',
    'Menschen mit unterschiedlichen Fähigkeiten, die an dieselbe Sache glauben: Eine vernetzte Diaspora kommt weiter und öffnet gemeinsam neue Möglichkeiten.',
    'Alle', 'Team nach Kategorie filtern', 'Unsere Geschichte', 'STORY',
    'Wir haben es selbst erlebt: in einem neuen Land ankommen, die Stille eines leeren Zimmers, das Gefühl, wieder ganz von vorne anzufangen. Ein neues System, eine neue Sprache, neue Codes.',
    'Was uns am meisten getroffen hat, war nicht die Schwierigkeit. Es war die Verschwendung. Das Wissen war da. Die Leute, die es schon geschafft hatten, auch. Es fehlte einfach der Kontakt zwischen beiden.',
    'Warum kämpft jede:r allein, wenn die Antworten nur einen Schritt entfernt sind?',
    'Diese Frage hat uns nicht mehr losgelassen. Also haben wir etwas daraus gemacht.',
    'So ist Level Up in Germany entstanden. Keine klassische Organisation, eher ein Versprechen: niemand muss diesen Weg allein gehen.',
    'Unsere Vision', 'Wir bauen die Brücke zwischen denen, die ', 'schon weiter sind',
    ', und denen, die gerade ankommen. Damit Erfahrung weitergeht, Fehler kleiner werden und ',
    'Chancen erreichbar', ' bleiben.', 'Kontakt', 'Treten Sie mit uns in Kontakt', 'Kontakt', 'Mitglied werden'
  ),
  (
    'who-we-are-en', 'en', 'About us', 'TEAM', 'Get to know the team',
    'People with complementary strengths, united by one belief: a connected diaspora goes further and opens more doors together.',
    'All', 'Filter the team by category', 'Our story', 'STORY',
    'We have lived it ourselves: arriving in a new country, the silence of an empty room, the weight of starting over. A new system, a new language, new unwritten rules.',
    'What hit us the hardest was not the difficulty. It was the waste. The knowledge was out there. The people who had figured it out were right there. What was missing was the link between the two.',
    'Why does everyone fight alone when the answers are only one step away?',
    'That question stayed with us. So we did something about it.',
    'That is how Level Up in Germany started. Not as a classic organisation, more as a promise: no one should have to walk this path alone.',
    'Our vision', 'We build the bridge between people who ', 'are already further along',
    ' and people who are just arriving. So that experience gets passed on, mistakes get smaller, and ',
    'opportunities stay within reach', '.', 'Get in touch', 'Reach out to us', 'Contact', 'Become a member'
  ),
  (
    'who-we-are-fr', 'fr', 'À propos', 'TEAM', 'Découvrez l’équipe',
    'Des personnes aux talents complémentaires, réunies par une conviction : une diaspora connectée va plus loin et ouvre davantage de possibilités ensemble.',
    'Tous', 'Filtrer l’équipe par catégorie', 'Notre histoire', 'STORY',
    'On l''a vécu nous-mêmes : arriver dans un nouveau pays, le silence d''une chambre vide, le poids de tout reprendre à zéro. Un nouveau système, une nouvelle langue, des codes qu''on ne connaît pas.',
    'Ce qui nous a le plus frappés, ce n''est pas la difficulté. C''est le gâchis. Le savoir était là. Les gens qui avaient déjà trouvé leur voie aussi. Ce qui manquait, c''était juste le lien entre les deux.',
    'Pourquoi se battre seul quand les réponses sont à un pas ?',
    'Cette question ne nous a pas lâchés. Alors on a fait quelque chose.',
    'C''est comme ça qu''est né Level Up in Germany. Pas vraiment une organisation classique, plutôt une promesse : personne ne devrait faire ce chemin tout seul.',
    'Notre vision', 'Nous faisons le pont entre ceux qui ', 'ont déjà avancé',
    ' et ceux qui arrivent. Pour que l''expérience se partage, que les erreurs coûtent moins cher et que les ',
    'opportunités restent accessibles', '.', 'Contact', 'Entrez en contact avec nous', 'Contact', 'Devenir membre'
  );
