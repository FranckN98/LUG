import type { Locale } from '@/i18n/config';
import {
  EVENT_2025_GALLERY_PATHS,
  EVENT_2026_GALLERY_PATHS,
  detail2025De,
  detail2025En,
  detail2025Fr,
  type ProgrammeBlock,
} from '@/content/events-2025-detail';
import { getProgramme2026 } from '@/content/events-2026-programme';

export type EventEdition = '2025' | '2026';

export type Speaker = {
  name: string;
  role: string;
  domain: string;
  image?: string;
  photoPositionX?: number;
  photoPositionY?: number;
};

export type ProgrammeItem = {
  time: string;
  title: string;
  desc?: string;
};

export type EventHighlight = { title: string; body: string };

export type EventData = {
  /** Thème / slogan de l'édition (affiché en grand dans le cadre rouge) */
  theme?: string;
  tagline?: string;
  timeRange?: string;
  programmeTitle?: string;
  programmeSubtitle?: string;
  /** Si false, le prix n’est pas affiché (hero + encadré date). */
  showPrice?: boolean;
  /** Placeholder visuel flouté (ex. 2026 avant annonce officielle). */
  priceBlurred?: boolean;
  /** Si false, la section « Programme de la journée » est masquée sur la page publique. */
  showProgramme?: boolean;
  price?: string;
  /** Image de fond optionnelle sous le dégradé (ex. bannière promo). */
  heroBackgroundImage?: string;
  audience?: string;
  programme: ProgrammeItem[];
  programmeBlocks?: ProgrammeBlock[];
  speakers: Speaker[];
  venue: { name: string; address: string; city: string; room?: string };
  date: string;
  dateShort?: string;
  partners?: string[];
  highlights?: EventHighlight[];
  contact?: { email?: string; phone?: string; instagram?: string };
  gallery: string[];
  galleryIntro?: string;
  exhibitorCount?: number;
  participantCount?: number;
  speakerCount?: number;
  videos: { id: string; title: string }[];
  /** Lien public vers le PDF du livre (1re éd.) — fichier dans public/downloads/ */
  firstEditionBookUrl?: string;
};

export const EVENT_EDITION_KPIS: Record<EventEdition, Pick<EventData, 'exhibitorCount' | 'participantCount' | 'speakerCount'>> = {
  '2025': { exhibitorCount: 7, participantCount: 130, speakerCount: 17 },
  '2026': { exhibitorCount: 28, participantCount: 250, speakerCount: 19 },
};

const gallery2025 = [...EVENT_2025_GALLERY_PATHS];

function programme2026(locale: Locale): Pick<EventData, 'programmeTitle' | 'programmeSubtitle' | 'programmeBlocks'> {
  const p = getProgramme2026(locale);
  return { programmeTitle: p.title, programmeSubtitle: p.subtitle, programmeBlocks: p.blocks };
}

/** Le programme détaillé (parcours, intervenants, badge DE) vit dans le code : il remplace celui de la base, qui ne sait pas le représenter. */
export function withOfficialProgramme(base: EventData, official: EventData): EventData {
  if (!official.programmeBlocks?.length) return base;
  return {
    ...base,
    programmeBlocks: official.programmeBlocks,
    programmeTitle: official.programmeTitle,
    programmeSubtitle: official.programmeSubtitle,
  };
}

const eventsContent: Record<
  Locale,
  {
    title: string;
    eyebrow: string;
    archivesLink: string;
    intro: string;
    /** Page d\u00e9di\u00e9e /events/levelup2025 */
    introDedicated2025: string;
    /** Page d\u00e9di\u00e9e /events/levelup2026 */
    introDedicated2026: string;
    tab2025: string;
    tab2026: string;
    backToEvents: string;
    openEdition: string;
    speakersSeeMore: string;
    speakersSeeLess: string;
    downloadBookTitle: string;
    downloadBookSubtitle: string;
    downloadBookAction: string;
    bookSpotlightEyebrow: string;
    /** Modal PDF / newsletter (gated download) */
    pdfModalTitle: string;
    pdfModalIntro: string;
    pdfEmailLabel: string;
    pdfSubmitLabel: string;
    pdfSendingLabel: string;
    pdfSuccessMessage: string;
    pdfConsentLabel: string;
    pdfPrivacyLinkText: string;
    /** Annonce accessibilité quand le prix est volontairement flouté */
    priceBlurredAria: string;
    /** Bloc billetterie de l'édition 2026 (remplace la section intervenants) */
    ticketCta: { label: string; subtitle: string; button: string };
    sections: {
      programme: string;
      speakers: string;
      venue: string;
      date: string;
      gallery: string;
      videos: string;
      comingSoon: string;
      partners: string;
      highlights: string;
      contact: string;
      time: string;
      price: string;
      audience: string;
      exhibitors: string;
      participants: string;
      speakersKpi: string;
      galleryPrev: string;
      galleryNext: string;
      /** Placeholders: {current}, {total} (1-based page numbers) */
      galleryPageInfo: string;
    };
    edition2025: EventData;
    edition2026: EventData;
  }
> = {
  de: {
    title: 'Events',
    eyebrow: 'Editionen',
    archivesLink: 'Archive anzeigen',
    intro:
      'Entdecken Sie die Editionen von Level Up in Germany - ihre Höhepunkte, Redner, prägenden Momente und die Vision jedes Events.',
    introDedicated2025:
      'Level Up in Germany 2025 - Rückblick auf die Mega-Konferenz: Programm, Galerie und Highlights.',
    introDedicated2026:
      'Level Up in Germany 2026 - Rückblick auf die 2. Ausgabe in Frankfurt: Programm, Galerie und Highlights.',
    tab2025: 'Level Up in Germany 2025',
    tab2026: 'Level Up in Germany 2026',
    backToEvents: '← Alle Editionen',
    openEdition: 'Edition öffnen',
    speakersSeeMore: 'Mehr anzeigen',
    speakersSeeLess: 'Weniger anzeigen',
    downloadBookTitle: 'Buch der 1. Ausgabe herunterladen',
    downloadBookSubtitle: 'Das digitale Buch mit Rückblick, Höhepunkten und Impulsen der ersten Ausgabe.',
    downloadBookAction: 'Buch jetzt herunterladen',
    bookSpotlightEyebrow: 'Das offizielle Buch der ersten Ausgabe',
    pdfModalTitle: 'PDF per E-Mail erhalten',
    pdfModalIntro:
      'Geben Sie Ihre E-Mail ein. Sie erhalten den Download-Link und können das PDF sofort öffnen.',
    pdfEmailLabel: 'E-Mail-Adresse',
    pdfSubmitLabel: 'PDF erhalten',
    pdfSendingLabel: 'Wird gesendet…',
    pdfSuccessMessage:
      'Erfolgreich gesendet. Der Download-Link wurde an Ihre E-Mail-Adresse verschickt.',
    pdfConsentLabel:
      'Ich möchte Neuigkeiten zu Level Up erhalten und habe die Datenschutzerklärung zur Kenntnis genommen (optional).',
    pdfPrivacyLinkText: 'Datenschutz',
    priceBlurredAria: 'Teilnahmepreis wird noch bekannt gegeben.',
    ticketCta: {
      label: 'Vergangene Ausgabe',
      subtitle: 'Die Ausgabe 2026 ist beendet. Melde dich für den Newsletter an, um von der nächsten Ausgabe zu erfahren.',
      button: 'Nächste Ausgabe entdecken',
    },
    sections: {
      programme: 'Programm',
      speakers: 'Redner:innen & Gäste',
      venue: 'Ort',
      date: 'Datum',
      gallery: 'Galerie',
      videos: 'Videos',
      comingSoon: 'In Kürze',
      partners: 'Partner & Sponsoren',
      highlights: 'Das erwartet Sie',
      contact: 'Kontakt',
      time: 'Uhrzeit',
      price: 'Teilnahme',
      audience: 'Zielgruppe',
      exhibitors: 'Aussteller',
      participants: 'Teilnehmende',
      speakersKpi: 'Speaker',
      galleryPrev: 'Zurück',
      galleryNext: 'Weiter',
      galleryPageInfo: 'Seite {current} von {total}',
    },
    edition2025: {
      ...detail2025De,
      programme: [],
      venue: {
        name: 'Frankfurt am Main',
        address: 'Mega-Konferenz · 1. Ausgabe',
        city: 'Deutschland',
        room: 'Details zur Location auf Anfrage / über die Anmeldung',
      },
      date: 'Samstag, 4. Oktober 2025',
      dateShort: '04.10.2025',
      gallery: [...gallery2025],
      videos: [],
      showPrice: false,
      firstEditionBookUrl: 'https://www.levelupingermany.com/ebook.pdf',
    },
    edition2026: {
      programme: [],
      ...programme2026('de'),
      speakers: [],
      theme: '',
      tagline: 'Mega-Konferenz · Ausgabe 2026 · Frankfurt',
      timeRange: '08h00 - 18h30',
      showPrice: false,
      priceBlurred: true,
      price: '40 €',
      audience: 'Studierende / Azubis · Berufstätige · Neuankömmlinge',
      exhibitorCount: 28,
      heroBackgroundImage: '/events/2026/mega-hero-banner.png',
      venue: {
        name: 'Frankfurt am Main',
        address: 'Am Flughafen 12 · 60549 Frankfurt am Main',
        city: 'Deutschland',
        room: 'THE SQUAIRE Conference Center',
      },
      date: 'Samstag, 17. Oktober 2026',
      dateShort: '17.10.2026',
      gallery: [...EVENT_2026_GALLERY_PATHS],
      videos: [],
      firstEditionBookUrl: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/eBook/Level%20Up%20in%20Germany%202025%20EBook.pdf',
    },
  },
  en: {
    title: 'Events',
    eyebrow: 'Editions',
    archivesLink: 'Open archives',
    intro:
      'Discover the editions of Level Up in Germany - their highlights, speakers, memorable moments and the vision behind each event.',
    introDedicated2025:
      'Level Up in Germany 2025 - Mega conference recap: programme, gallery and highlights.',
    introDedicated2026:
      'Level Up in Germany 2026 - a look back at the 2nd edition in Frankfurt: programme, gallery and highlights.',
    tab2025: 'Level Up in Germany 2025',
    tab2026: 'Level Up in Germany 2026',
    backToEvents: '← All editions',
    openEdition: 'Open edition',
    speakersSeeMore: 'Show more',
    speakersSeeLess: 'Show less',
    downloadBookTitle: 'Download the 1st edition book',
    downloadBookSubtitle: 'Explore the digital book with the first edition’s recap, highlights and key takeaways.',
    downloadBookAction: 'Download the book',
    bookSpotlightEyebrow: 'The official first-edition book',
    pdfModalTitle: 'Get the PDF by email',
    pdfModalIntro:
      'Enter your email address. We will send you the download link and open the PDF in a new tab.',
    pdfEmailLabel: 'Email address',
    pdfSubmitLabel: 'Receive the PDF',
    pdfSendingLabel: 'Sending…',
    pdfSuccessMessage:
      'Sent successfully. The download link has been emailed to you.',
    pdfConsentLabel:
      'I would like to receive updates about Level Up and I have read the privacy policy (optional).',
    pdfPrivacyLinkText: 'Privacy',
    priceBlurredAria: 'Ticket price will be announced later.',
    ticketCta: {
      label: 'Past edition',
      subtitle: 'The 2026 edition has ended. Sign up to our newsletter to hear about the next edition.',
      button: 'Discover the next edition',
    },
    sections: {
      programme: 'Programme',
      speakers: 'Speakers & guests',
      venue: 'Venue',
      date: 'Date',
      gallery: 'Gallery',
      videos: 'Videos',
      comingSoon: 'Coming soon',
      partners: 'Partners & sponsors',
      highlights: 'What to expect',
      contact: 'Contact',
      time: 'Time',
      price: 'Ticket',
      audience: 'Who it’s for',
      exhibitors: 'Exhibitors',
      participants: 'Participants',
      speakersKpi: 'Speakers',
      galleryPrev: 'Previous',
      galleryNext: 'Next',
      galleryPageInfo: 'Page {current} of {total}',
    },
    edition2025: {
      ...detail2025En,
      programme: [],
      venue: {
        name: 'Frankfurt am Main',
        address: 'Mega Conference · 1st edition',
        city: 'Germany',
        room: 'Venue details via registration / on request',
      },
      date: 'Saturday, October 4, 2025',
      dateShort: 'Oct 4, 2025',
      gallery: [...gallery2025],
      videos: [],
      showPrice: false,
      firstEditionBookUrl: 'https://www.levelupingermany.com/ebook.pdf',
    },
    edition2026: {
      programme: [],
      ...programme2026('en'),
      speakers: [],
      theme: '',
      tagline: 'Mega Conference · 2026 edition · Frankfurt',
      timeRange: '08:00 - 18:30',
      showPrice: false,
      priceBlurred: true,
      price: '40 €',
      audience: 'Students / apprentices · Workers · Newcomers',
      heroBackgroundImage: '/events/2026/mega-hero-banner.png',
      exhibitorCount: 28,
      venue: {
        name: 'Frankfurt am Main',
        address: 'Am Flughafen 12 · 60549 Frankfurt am Main',
        city: 'Germany',
        room: 'THE SQUAIRE Conference Center',
      },
      date: 'Saturday, October 17, 2026',
      dateShort: 'Oct 17, 2026',
      gallery: [...EVENT_2026_GALLERY_PATHS],
      videos: [],
      firstEditionBookUrl: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/eBook/Level%20Up%20in%20Germany%202025%20EBook.pdf',
    },
  },
  fr: {
    title: 'Événements',
    eyebrow: 'Éditions',
    archivesLink: 'Voir les archives',
    intro:
      'Découvrez les éditions de Level Up in Germany à travers leurs temps forts, leurs intervenants, leurs moments marquants et la vision portée par chaque événement.',
    introDedicated2025:
      'Level Up in Germany 2025 - rétrospective de la méga-conférence : programme, galerie et temps forts.',
    introDedicated2026:
      'Level Up in Germany 2026 - rétrospective de la 2e édition à Francfort : programme, galerie et temps forts.',
    tab2025: 'Level Up in Germany 2025',
    tab2026: 'Level Up in Germany 2026',
    backToEvents: '← Toutes les éditions',
    openEdition: 'Ouvrir l’édition',
    speakersSeeMore: 'Voir plus',
    speakersSeeLess: 'Voir moins',
    downloadBookTitle: 'Télécharger le livre de la 1re édition',
    downloadBookSubtitle: 'Retrouvez le bilan, les temps forts et les idées marquantes de cette première édition.',
    downloadBookAction: 'Télécharger le livre',
    bookSpotlightEyebrow: 'Le livre officiel de la première édition',
    pdfModalTitle: 'Recevoir le PDF par e-mail',
    pdfModalIntro:
      'Indiquez votre adresse e-mail. Nous vous enverrons le lien de téléchargement et ouvrirons le PDF dans un nouvel onglet.',
    pdfEmailLabel: 'Adresse e-mail',
    pdfSubmitLabel: 'Recevoir le PDF',
    pdfSendingLabel: 'Envoi en cours…',
    pdfSuccessMessage:
      'Envoi réussi. Le lien de téléchargement a bien été envoyé.',
    pdfConsentLabel:
      'Je souhaite recevoir des actualités sur Level Up et j’ai pris connaissance de la politique de confidentialité (optionnel).',
    pdfPrivacyLinkText: 'Confidentialité',
    priceBlurredAria: 'Le tarif sera communiqué prochainement.',
    ticketCta: {
      label: 'Édition passée',
      subtitle: 'L’édition 2026 est terminée. Inscris-toi à notre newsletter pour être informé·e de la prochaine édition.',
      button: 'Découvrir la prochaine édition',
    },
    sections: {
      programme: 'Programme',
      speakers: 'Intervenants & invités',
      venue: 'Lieu',
      date: 'Date',
      gallery: 'Galerie',
      videos: 'Vidéos',
      comingSoon: 'Bientôt',
      partners: 'Partenaires & sponsors',
      highlights: 'Au programme',
      contact: 'Contact',
      time: 'Horaires',
      price: 'Participation',
      audience: 'Public',
      exhibitors: 'Exposants',
      participants: 'Participants',
      speakersKpi: 'Intervenants',
      galleryPrev: 'Précédent',
      galleryNext: 'Suivant',
      galleryPageInfo: 'Page {current} sur {total}',
    },
    edition2025: {
      ...detail2025Fr,
      programme: [],
      venue: {
        name: 'Francfort-sur-le-Main',
        address: 'Méga-conférence · 1re édition',
        city: 'Allemagne',
        room: 'Lieu précis communiqué à l’inscription / sur demande',
      },
      date: 'Samedi 4 octobre 2025',
      dateShort: '04.10.2025',
      gallery: [...gallery2025],
      videos: [],
      showPrice: false,
      firstEditionBookUrl: 'https://www.levelupingermany.com/ebook.pdf',
    },
    edition2026: {
      programme: [],
      ...programme2026('fr'),
      speakers: [],
      theme: '',
      tagline: 'Méga-conférence · Édition 2026 · Francfort',
      timeRange: '08h00 - 18h30',
      showPrice: false,
      priceBlurred: true,
      price: '40 €',
      audience: 'Étudiants / Azubi · Travailleurs · Nouveaux arrivants',
      heroBackgroundImage: '/events/2026/mega-hero-banner.png',
      exhibitorCount: 28,
      venue: {
        name: 'Francfort-sur-le-Main',
        address: 'Am Flughafen 12 · 60549 Francfort-sur-le-Main',
        city: 'Allemagne',
        room: 'THE SQUAIRE Conference Center',
      },
      date: 'Samedi 17 octobre 2026',
      dateShort: '17.10.2026',
      gallery: [...EVENT_2026_GALLERY_PATHS],
      videos: [],
      firstEditionBookUrl: 'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/eBook/Level%20Up%20in%20Germany%202025%20EBook.pdf',
    },
  },
};

export const eventsCopy = eventsContent;
