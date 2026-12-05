import type { Locale } from '@/i18n/config';

export type HomeFormatCardCopy = {
  slot: number;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  focalPointX: number;
  focalPointY: number;
  altText: string;
};

export type HomeFormatsCopy = {
  title: string;
  subtitle: string;
  cards: [HomeFormatCardCopy, HomeFormatCardCopy, HomeFormatCardCopy];
};

export const homeFormatsContent: Record<Locale, HomeFormatsCopy> = {
  fr: {
    title: 'Trois formats pour passer à l’action',
    subtitle: 'Des rencontres, des parcours et des échanges pour avancer dans sa carrière et ses projets.',
    cards: [
      {
        slot: 0,
        title: 'La grande conférence annuelle',
        subtitle: 'Des parcours inspirants, des rencontres qui ouvrent des portes.',
        description: 'Nous réunissons des personnalités des diasporas africaines et d’autres horizons pour partager leurs parcours professionnels et entrepreneuriaux, inspirer les jeunes et créer des connexions utiles.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
      {
        slot: 1,
        title: 'Business and Career Tour',
        subtitle: 'À la rencontre de celles et ceux qui entreprennent et construisent leur carrière.',
        description: 'Des documentaires et des rencontres pour découvrir des entrepreneurs et des professionnels, explorer leur quotidien et comprendre les choix, les défis et les étapes de leur réussite.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
      {
        slot: 2,
        title: 'Les formats interactifs',
        subtitle: 'Échanger, apprendre et passer à l’action.',
        description: 'Des ateliers et des échanges participatifs pour approfondir ses connaissances, confronter ses idées et développer des compétences utiles à sa carrière et à ses projets.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
    ],
  },
  en: {
    title: 'Three formats to take action',
    subtitle: 'Meet-ups, journeys and conversations to move forward in your career and projects.',
    cards: [
      {
        slot: 0,
        title: 'The Annual Conference',
        subtitle: 'Inspiring journeys, encounters that open doors.',
        description: 'We bring together inspiring people from African diasporas and other backgrounds to share their professional and entrepreneurial journeys, inspire young people and create meaningful connections.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
      {
        slot: 1,
        title: 'Business and Career Tour',
        subtitle: 'Meet people building businesses and shaping their careers.',
        description: 'Documentaries and meet-ups introduce entrepreneurs and professionals, their daily work, and the choices, challenges and milestones behind their success.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
      {
        slot: 2,
        title: 'Interactive Formats',
        subtitle: 'Exchange ideas, learn and take action.',
        description: 'Workshops and participatory conversations deepen knowledge, test ideas and build practical skills for careers and personal projects.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
    ],
  },
  de: {
    title: 'Drei Formate, um ins Handeln zu kommen',
    subtitle: 'Begegnungen, Entwicklungswege und Austausch für den nächsten Schritt in Karriere und eigenen Projekten.',
    cards: [
      {
        slot: 0,
        title: 'Die große Jahreskonferenz',
        subtitle: 'Inspirierende Wege, Begegnungen, die Türen öffnen.',
        description: 'Wir bringen Persönlichkeiten aus afrikanischen Diasporas und anderen Lebenswelten zusammen, damit sie ihre beruflichen und unternehmerischen Wege teilen, junge Menschen inspirieren und wertvolle Kontakte schaffen.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
      {
        slot: 1,
        title: 'Business and Career Tour',
        subtitle: 'Menschen kennenlernen, die Unternehmen gründen und ihre Karriere gestalten.',
        description: 'Dokumentationen und Begegnungen geben Einblicke in den Alltag von Unternehmer:innen und Berufstätigen. Entdecke ihre Entscheidungen, Herausforderungen und die Etappen ihres Erfolgs.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
      {
        slot: 2,
        title: 'Interaktive Formate',
        subtitle: 'Austauschen, lernen und ins Handeln kommen.',
        description: 'Workshops und partizipative Gespräche vertiefen Wissen, bringen unterschiedliche Ideen zusammen und stärken Kompetenzen für Karriere und eigene Projekte.',
        imageUrl: '', focalPointX: 50, focalPointY: 50, altText: '',
      },
    ],
  },
};
