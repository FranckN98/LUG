/**
 * Core Team — r\u00f4les { de, en, fr } selon la langue du site (header).
 * Images : public/team/core-01.png ... core-08.png
 */

export type CoreTeamMember = {
  image: string;
  name: string;
  role: { de: string; en: string; fr: string };
  bio?: { de: string; en: string; fr: string };
  linkedin?: string;
};

export type CoreTeamCategory = {
  id: string;
  nameDe: string;
  nameEn: string;
  nameFr: string;
  sortOrder: number;
  memberNames: string[];
};

export const CORE_TEAM_CATEGORIES: CoreTeamCategory[] = [
  {
    id: 'team-board-management',
    nameDe: 'Leitungsteam',
    nameEn: 'Board Management',
    nameFr: 'Équipe dirigeante',
    sortOrder: 10,
    memberNames: ['Franck Ngami', 'Dani Wankeu', 'Vayesma Kamte', 'Valdo Djeumo', 'Ryan Curtis Doumbeu'],
  },
  {
    id: 'team-it',
    nameDe: 'IT',
    nameEn: 'IT',
    nameFr: 'Informatique',
    sortOrder: 20,
    memberNames: ['Franck Ngami', 'Ryan Curtis Doumbeu'],
  },
  {
    id: 'team-event-coordination',
    nameDe: 'Eventkoordination',
    nameEn: 'Event Coordination',
    nameFr: 'Coordination événementielle',
    sortOrder: 30,
    memberNames: ['Nelly Ateba', 'Sonia Nguembou'],
  },
  {
    id: 'team-marketing',
    nameDe: 'Marketing',
    nameEn: 'Marketing',
    nameFr: 'Marketing',
    sortOrder: 40,
    memberNames: ['Dani Wankeu', 'Sharone Binyom', 'Armelle Nechi', 'Valdo Djeumo', 'Tsague Serena Noumedem', 'Florent Ateba'],
  },
  {
    id: 'team-partnerships',
    nameDe: 'Partnerschaften',
    nameEn: 'Partnerships',
    nameFr: 'Partenariats',
    sortOrder: 50,
    memberNames: ['Franck Ngami', 'Daniela Tcheinwo'],
  },
];

export const CORE_TEAM_MEMBERS: CoreTeamMember[] = [
  {
    image: '/team/core-03.png',
    name: 'Franck Ngami',
    role: {
      de: 'Präsident und Organisationsleiter',
      en: 'President & Organizational Lead',
      fr: 'Président et responsable de l’organisation',
    },
  },
  {
    image: '/team/core-08.png',
    name: 'Dani Wankeu',
    role: {
      de: 'Vizepräsidentin, Strategie und Operations / Marketingleiterin',
      en: 'Vice President, Strategy & Operations / Marketing Director',
      fr: 'Vice-présidente, stratégie et opérations / Directrice marketing',
    },
  },
  {
    image: '/team/core-04.png',
    name: 'Nelly Ateba',
    role: {
      de: 'Generalsekretärin und Eventkoordinatorin',
      en: 'General Secretary & Event Coordinator',
      fr: 'Secrétaire générale et coordinatrice événementielle',
    },
  },
  {
    image: '/team/core-02.png',
    name: 'Ryan Curtis Doumbeu',
    role: {
      de: 'Verantwortlicher für IT und Finanzen',
      en: 'IT & Finance Lead',
      fr: 'Responsable IT et finances',
    },
  },
  {
    image: '/team/core-07.png',
    name: 'Vayesma Kamte',
    role: {
      de: 'Leitung Projekte und Innovation',
      en: 'Projects & Innovation Lead',
      fr: 'Responsable projets et innovation',
    },
  },
  {
    image: '/team/core-06.png',
    name: 'Valdo Djeumo',
    role: {
      de: 'Visueller Storyteller',
      en: 'Visual Storyteller',
      fr: 'Créateur de contenus visuels',
    },
  },
  {
    image: '/team/core-01.png',
    name: 'Sonia Nguembou',
    role: {
      de: 'Eventkoordinatorin',
      en: 'Event Coordinator',
      fr: 'Coordinatrice événementielle',
    },
  },
  {
    image: '/team/core-01.png',
    name: 'Sharone Binyom',
    role: {
      de: 'Videograf',
      en: 'Videographer',
      fr: 'Vidéaste',
    },
  },
  {
    image: '/team/core-01.png',
    name: 'Armelle Nechi',
    role: {
      de: 'Kommunikation und Content',
      en: 'Communications & Content',
      fr: 'Communication et contenu',
    },
  },
  {
    image: '/team/core-01.png',
    name: 'Tsague Serena Noumedem',
    role: {
      de: 'Kommunikation und Content',
      en: 'Communications & Content',
      fr: 'Communication et contenu',
    },
  },
  {
    image: '/team/core-01.png',
    name: 'Florent Ateba',
    role: {
      de: 'Grafikdesigner',
      en: 'Graphic Designer',
      fr: 'Graphiste',
    },
  },
  {
    image: '/team/core-01.png',
    name: 'Daniela Tcheinwo',
    role: {
      de: 'Partnerschaftsmanagerin',
      en: 'Partnerships Manager',
      fr: 'Responsable des partenariats',
    },
  },
];
