import type { Locale } from '@/i18n/config';

export type WhoWeArePageCopy = {
  title: string;
  heroWatermark: string;
  heroEyebrow: string;
  heroLead: string;
  allCategoriesLabel: string;
  teamFilterLabel: string;
  storyHeading: string;
  storyWatermark: string;
  storyLeftFirst: string;
  storyLeftSecond: string;
  storyHighlight: string;
  storyRightFirst: string;
  storyRightSecond: string;
  visionHeading: string;
  visionLead: string;
  visionEmphasisOne: string;
  visionMiddle: string;
  visionEmphasisTwo: string;
  visionEnding: string;
  missionHeading: string;
  missionBody: string;
  ctaEyebrow: string;
  ctaHeading: string;
  ctaContactLabel: string;
  ctaMembershipLabel: string;
};

export const whoWeAreContent: Record<Locale, WhoWeArePageCopy> = {
  de: {
    title: 'Über uns',
    heroWatermark: 'TEAM',
    heroEyebrow: 'Lernen Sie das Team kennen',
    heroLead: 'Menschen mit unterschiedlichen Fähigkeiten, die an dieselbe Sache glauben: Eine vernetzte Diaspora kommt weiter und öffnet gemeinsam neue Möglichkeiten.',
    allCategoriesLabel: 'Alle',
    teamFilterLabel: 'Team nach Kategorie filtern',
    storyHeading: 'Unsere Geschichte',
    storyWatermark: 'STORY',
    storyLeftFirst: 'Wir haben es selbst erlebt: in einem neuen Land ankommen, die Stille eines leeren Zimmers, das Gefühl, wieder ganz von vorne anzufangen. Ein neues System, eine neue Sprache, neue Codes.',
    storyLeftSecond: 'Was uns am meisten getroffen hat, war nicht die Schwierigkeit. Es war die Verschwendung. Das Wissen war da. Die Leute, die es schon geschafft hatten, auch. Es fehlte einfach der Kontakt zwischen beiden.',
    storyHighlight: 'Warum kämpft jede:r allein, wenn die Antworten nur einen Schritt entfernt sind?',
    storyRightFirst: 'Diese Frage hat uns nicht mehr losgelassen. Also haben wir etwas daraus gemacht.',
    storyRightSecond: 'So ist Level Up in Germany entstanden. Keine klassische Organisation, eher ein Versprechen: niemand muss diesen Weg allein gehen.',
    visionHeading: 'Unsere Vision',
    visionLead: 'Wir bauen die Brücke zwischen denen, die ',
    visionEmphasisOne: 'schon weiter sind',
    visionMiddle: ', und denen, die gerade ankommen. Damit Erfahrung weitergeht, Fehler kleiner werden und ',
    visionEmphasisTwo: 'Chancen erreichbar',
    visionEnding: ' bleiben.',
    missionHeading: 'Unsere Mission',
    missionBody: 'Wir bringen diejenigen zusammen, die ihren Weg bereits gegangen sind, und diejenigen, die ihren eigenen gestalten. Mit Konferenzen, Veranstaltungen und persönlichem Austausch schaffen wir Möglichkeiten, zu lernen, zusammenzuarbeiten und Ambitionen in konkrete Projekte zu verwandeln.',
    ctaEyebrow: 'Kontakt',
    ctaHeading: 'Treten Sie mit uns in Kontakt',
    ctaContactLabel: 'Kontakt',
    ctaMembershipLabel: 'Mitglied werden',
  },
  en: {
    title: 'About us',
    heroWatermark: 'TEAM',
    heroEyebrow: 'Get to know the team',
    heroLead: 'People with complementary strengths, united by one belief: a connected diaspora goes further and opens more doors together.',
    allCategoriesLabel: 'All',
    teamFilterLabel: 'Filter the team by category',
    storyHeading: 'Our story',
    storyWatermark: 'STORY',
    storyLeftFirst: 'We have lived it ourselves: arriving in a new country, the silence of an empty room, the weight of starting over. A new system, a new language, new unwritten rules.',
    storyLeftSecond: 'What hit us the hardest was not the difficulty. It was the waste. The knowledge was out there. The people who had figured it out were right there. What was missing was the link between the two.',
    storyHighlight: 'Why does everyone fight alone when the answers are only one step away?',
    storyRightFirst: 'That question stayed with us. So we did something about it.',
    storyRightSecond: 'That is how Level Up in Germany started. Not as a classic organisation, more as a promise: no one should have to walk this path alone.',
    visionHeading: 'Our vision',
    visionLead: 'We build the bridge between people who ',
    visionEmphasisOne: 'are already further along',
    visionMiddle: ' and people who are just arriving. So that experience gets passed on, mistakes get smaller, and ',
    visionEmphasisTwo: 'opportunities stay within reach',
    visionEnding: '.',
    missionHeading: 'Our mission',
    missionBody: 'We bring together those who have already found their path and those building their own. Through our conferences, events and conversations, we create opportunities to learn, collaborate and turn ambitions into tangible projects.',
    ctaEyebrow: 'Get in touch',
    ctaHeading: 'Reach out to us',
    ctaContactLabel: 'Contact',
    ctaMembershipLabel: 'Become a member',
  },
  fr: {
    title: 'À propos',
    heroWatermark: 'TEAM',
    heroEyebrow: 'Découvrez l’équipe',
    heroLead: 'Des personnes aux talents complémentaires, réunies par une conviction : une diaspora connectée va plus loin et ouvre davantage de possibilités ensemble.',
    allCategoriesLabel: 'Tous',
    teamFilterLabel: 'Filtrer l’équipe par catégorie',
    storyHeading: 'Notre histoire',
    storyWatermark: 'STORY',
    storyLeftFirst: 'On l\'a vécu nous-mêmes : arriver dans un nouveau pays, le silence d\'une chambre vide, le poids de tout reprendre à zéro. Un nouveau système, une nouvelle langue, des codes qu\'on ne connaît pas.',
    storyLeftSecond: 'Ce qui nous a le plus frappés, ce n\'est pas la difficulté. C\'est le gâchis. Le savoir était là. Les gens qui avaient déjà trouvé leur voie aussi. Ce qui manquait, c\'était juste le lien entre les deux.',
    storyHighlight: 'Pourquoi se battre seul quand les réponses sont à un pas ?',
    storyRightFirst: 'Cette question ne nous a pas lâchés. Alors on a fait quelque chose.',
    storyRightSecond: 'C\'est comme ça qu\'est né Level Up in Germany. Pas vraiment une organisation classique, plutôt une promesse : personne ne devrait faire ce chemin tout seul.',
    visionHeading: 'Notre vision',
    visionLead: 'Nous faisons le pont entre ceux qui ',
    visionEmphasisOne: 'ont déjà avancé',
    visionMiddle: ' et ceux qui arrivent. Pour que l\'expérience se partage, que les erreurs coûtent moins cher et que les ',
    visionEmphasisTwo: 'opportunités restent accessibles',
    visionEnding: '.',
    missionHeading: 'Notre mission',
    missionBody: 'Nous réunissons celles et ceux qui ont tracé leur voie et celles et ceux qui construisent la leur. À travers nos conférences, nos événements et nos échanges, nous créons des occasions d’apprendre, de collaborer et de transformer les ambitions en projets concrets.',
    ctaEyebrow: 'Contact',
    ctaHeading: 'Entrez en contact avec nous',
    ctaContactLabel: 'Contact',
    ctaMembershipLabel: 'Devenir membre',
  },
};
