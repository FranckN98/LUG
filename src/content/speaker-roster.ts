import type { Locale } from '@/i18n/config';
import type { Speaker } from '@/content/events';

type LocalizedText = Record<Locale, string>;

type ProfileDefinition = {
  name: string;
  aliases?: string[];
  image: string;
  role: LocalizedText;
  company?: string;
  complement?: LocalizedText;
};

export type SpeakerProfile = {
  name: string;
  role: string;
  company?: string;
  complement?: string;
  image?: string;
  photoPositionX: number;
  photoPositionY: number;
};

export type ModeratorProfile = SpeakerProfile & { track: string };

const speakerDefinitions: Record<'2026', ProfileDefinition[]> = {
  '2026': [
    {
      name: 'Souleymane Niang', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/6a484b8a-225c-4392-b0f5-500edc1b457a.jpeg', role: { fr: 'CEO et fondateur', en: 'CEO & Founder', de: 'CEO und Gründer' }, company: 'Niang Coaching',
      complement: { fr: '25 ans de carrière internationale', en: '25 years of international experience', de: '25 Jahre internationale Berufserfahrung' },
    },
    {
      name: 'Eric Nges', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/ec4561e9-38a5-4506-adcc-6a7f42840c11.jpeg', role: { fr: 'Directeur exécutif', en: 'Executive Director', de: 'Executive Director' }, company: 'JP Morgan',
    },
    {
      name: 'Franklin Ndjingue', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/1ffd6964-335e-4bc2-b690-bc35c09c26f1.jpeg', role: { fr: 'Expert en cybersécurité', en: 'Cybersecurity Expert', de: 'Cybersicherheitsexperte' }, company: 'Bosch',
      complement: { fr: 'Investisseur immobilier', en: 'Real-estate investor', de: 'Immobilieninvestor' },
    },
    {
      name: 'Ange Simo', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/6996e225-c386-4de4-b4b6-6b87c7cc3439.jpeg', role: { fr: 'Responsable de secteur', en: 'Area Manager', de: 'Gebietsleiter' }, company: 'Amazon',
      complement: { fr: 'Vice-présidente chez MAPIOLE', en: 'Vice President at MAPIOLE', de: 'Vizepräsidentin bei MAPIOLE' },
    },
    {
      name: 'Prof. Dr Giles Nana', aliases: ['Prof. Dr. Giles-Arnaud Nzouankeu Nana'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/b7692524-dbbf-48fd-abcf-517f77fab766.jpeg',
      role: { fr: 'Professeur de mathématiques et science des données', en: 'Professor of Mathematics & Data Science', de: 'Professor für Mathematik und Data Science' },
      complement: { fr: 'Investisseur · Ancien responsable des risques bancaires', en: 'Investor · Former banking risk leader', de: 'Investor · Ehemaliger Leiter für Bankrisiken' },
    },
    {
      name: 'Raphelin Ndongmo', aliases: ['Raphaël Ndongmo'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/ea5863a4-9e5a-495b-b9e5-43507db45db2.png',
      role: { fr: 'Cofondateur et CEO', en: 'Co-founder & CEO', de: 'Mitgründer und CEO' }, company: 'NDCT24',
      complement: { fr: 'Soins intensifs', en: 'Intensive care', de: 'Intensivpflege' },
    },
    {
      name: 'Gael Djoukang Necdem, MBA', aliases: ['Gaël Djoukang Necdem, MBA'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/cf3e5a84-b01e-4479-8769-55b49518d516.jpeg',
      role: { fr: 'Ingénieur industriel', en: 'Industrial Engineer', de: 'Wirtschaftsingenieur' }, company: 'Bosch',
      complement: { fr: 'Investisseur', en: 'Investor', de: 'Investor' },
    },
    {
      name: 'Lydie Fonkwe', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/93227957-de97-4954-9dcf-65326b770141.jpeg', role: { fr: 'Fondatrice', en: 'Founder', de: 'Gründerin' }, company: 'Familov',
      complement: { fr: 'Consultante en stratégie d’entreprise', en: 'Business strategy consultant', de: 'Unternehmensstrategieberaterin' },
    },
    {
      name: 'Arnaud Djoumbou, MBA', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/6a755375-4809-4fea-9c4d-0e76c5716fc1.png', role: { fr: 'Fondateur de Cave des Montagnes', en: 'Founder of Cave des Montagnes', de: 'Gründer von Cave des Montagnes' }, company: 'Cave des Montagnes',
      complement: { fr: 'Entrepreneur agroalimentaire', en: 'Agri-food entrepreneur', de: 'Agrar- und Lebensmittelunternehmer' },
    },
    {
      name: 'Dr Constantin Fahom', aliases: ['Constantin Fahom'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/da2c642e-270b-443a-a20b-8a1e6bb8ebd6.jpeg',
      role: { fr: 'Coach de carrière', en: 'Career Coach', de: 'Karrierecoach' },
      complement: { fr: 'Expert en développement professionnel', en: 'Professional Development Expert', de: 'Experte für berufliche Entwicklung' },
    },
    {
      name: 'Ted Nguelemo', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/46e040b1-588f-4098-bd6a-af0ccfe625a3.png', role: { fr: 'Coordinateur de projets logiciels', en: 'Software Project Coordinator', de: 'Software-Projektkoordinator' }, company: 'Tesla',
      complement: { fr: 'Coach en développement de carrière', en: 'Career Development Coach', de: 'Coach für berufliche Entwicklung' },
    },
    {
      name: 'Marina Kengne', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/516784ad-488b-4f1b-aef1-e2c439a540b2.jpeg', role: { fr: 'Pédagogue et experte en développement de carrière en soins infirmiers', en: 'Educator and career development expert in nursing', de: 'Pädagogin und Expertin für Karriereentwicklung in der Pflege' },
      complement: { fr: 'Développement de carrière', en: 'Career development', de: 'Berufliche Entwicklung' },
    },
    {
      name: 'Aurélien Donkeng', aliases: ['Aurelien Donkeng'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/b0cb3aa9-c26f-4ba4-bdea-234e716875d0.jpeg',
      role: { fr: 'Manager des soins', en: 'Care Manager', de: 'Pflegemanager' },
      complement: { fr: 'Développement de carrière', en: 'Career development', de: 'Berufliche Entwicklung' },
    },
    {
      name: 'Dr. Oscard Domguia', aliases: ['Dr Jean Oscar Domguia'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/995184d5-da76-4f57-b5a6-18914e76f271.jpeg',
      role: { fr: 'Chef de projet automobile et enseignant universitaire', en: 'Automotive Project Manager & University Lecturer', de: 'Automobil-Projektmanager und Hochschuldozent' },
      complement: { fr: 'Fondateur de Germany Success Academy', en: 'Founder of Germany Success Academy', de: 'Gründer der Germany Success Academy' },
    },
    {
      name: 'Joel Tumamo', aliases: ['Joël Tumamo'], image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/59e24bcb-1e10-45c8-9c3b-bc1482d8af13.png',
      role: { fr: 'Ingénieur logiciel', en: 'Software Engineer', de: 'Softwareentwickler' },
      complement: { fr: 'Expert en automatisation par l’IA', en: 'AI automation expert', de: 'Experte für KI-Automatisierung' },
    },
    {
      name: 'Michèle Tchatchou', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/e9917b92-0a2f-405b-b05c-ebaac1af18ca.jpeg', role: { fr: 'Fondatrice', en: 'Founder', de: 'Gründerin' }, company: 'PICARDE',
      complement: { fr: 'Entrepreneure agroalimentaire', en: 'Agri-food entrepreneur', de: 'Agrar- und Lebensmittelunternehmerin' },
    },
    {
      name: 'Franc Fotso', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/7c636522-6162-4e9a-8bdc-50349bf4b336.jpeg', role: { fr: "Directeur d'établissement en soins infirmiers", en: 'Director of a nursing care facility', de: 'Einrichtungsleiter in der Pflege' },
    },
    {
      name: 'Christian Mbiafeu', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/bde891ad-5158-4b90-9742-0e764853533d.jpeg', role: { fr: 'Senior Manager qualité', en: 'Senior Quality Manager', de: 'Senior Quality Manager' }, company: 'STERIS',
    },
  ],
};

// Put established employers and senior corporate roles first for sponsor-facing discovery.
const sponsorRelevanceOrder = [
  'Eric Nges',
  'Franklin Ndjingue',
  'Gael Djoukang Necdem, MBA',
  'Ange Simo',
  'Ted Nguelemo',
  'Christian Mbiafeu',
  'Souleymane Niang',
  'Prof. Dr Giles Nana',
  'Raphelin Ndongmo',
  'Lydie Fonkwe',
  'Arnaud Djoumbou, MBA',
  'Michèle Tchatchou',
  'Dr. Oscard Domguia',
  'Dr Constantin Fahom',
  'Joel Tumamo',
  'Marina Kengne',
  'Aurélien Donkeng',
  'Franc Fotso',
];

const moderatorDefinitions: Record<'2026', Array<ProfileDefinition & { track: LocalizedText; aliases?: string[] }>> = {
  '2026': [
    {
      name: 'Aisosa Erhahon-Nanna', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/4b48e17e-628b-47f1-aa1a-fa5da537edd2.jpg', role: { fr: 'Modération', en: 'Moderator', de: 'Moderation' },
      track: { fr: 'Lancement de carrière', en: 'Career Launch', de: 'Karrierestart' },
    },
    {
      name: 'Eddy Gaetan Mbiakop', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/344c9f8b-590d-4845-80a1-27bc87af1d1e.jpg', role: { fr: 'Modération', en: 'Moderator', de: 'Moderation' },
      track: { fr: 'Excellence en santé', en: 'Healthcare Excellence', de: 'Exzellenz im Gesundheitswesen' },
    },
    {
      name: 'Melissa Tezanou', image: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/f096abc5-57c9-4041-a8b4-d90e654d750c.jpeg', role: { fr: 'Modération', en: 'Moderator', de: 'Moderation' },
      track: { fr: 'Croissance des entreprises', en: 'Business Growth', de: 'Unternehmenswachstum' },
    },
  ],
};

function normalizeName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findPortrait(definition: ProfileDefinition, eventSpeakers: Speaker[]) {
  const names = [definition.name, ...(definition.aliases ?? [])].map(normalizeName);
  return eventSpeakers.find((speaker) => names.includes(normalizeName(speaker.name)) && speaker.image);
}

export function getEditionSpeakerProfiles(edition: string, locale: Locale, eventSpeakers: Speaker[] = []): SpeakerProfile[] {
  if (edition !== '2026') return [];
  return [...speakerDefinitions['2026']]
    .sort((a, b) => sponsorRelevanceOrder.indexOf(a.name) - sponsorRelevanceOrder.indexOf(b.name))
    .map((definition) => {
    const portrait = findPortrait(definition, eventSpeakers);
    return {
      name: definition.name,
      role: definition.role[locale],
      company: definition.company,
      complement: definition.complement?.[locale],
      image: portrait?.image || definition.image,
      photoPositionX: portrait?.photoPositionX ?? 50,
      photoPositionY: portrait?.photoPositionY ?? 50,
    };
    });
}

export function getEditionModeratorProfiles(edition: string, locale: Locale, eventSpeakers: Speaker[] = []): ModeratorProfile[] {
  if (edition !== '2026') return [];
  return moderatorDefinitions['2026'].map((definition) => {
    const portrait = findPortrait(definition, eventSpeakers);
    return {
      name: definition.name,
      role: definition.role[locale],
      track: definition.track[locale],
      image: portrait?.image || definition.image,
      photoPositionX: portrait?.photoPositionX ?? 50,
      photoPositionY: portrait?.photoPositionY ?? 50,
    };
  });
}
