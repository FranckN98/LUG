/**
 * Coordonnées affichées sur le site (footer, etc.).
 * Mettre à jour ici pour tout synchroniser.
 */
export const SITE_CONTACT = {
  email: 'info@levelupingermany.com',
  phoneDisplay: '+49 176 30101356',
} as const;

export const SITE_CONTACT_PHONE_E164 = SITE_CONTACT.phoneDisplay.replace(/\s/g, '');
export const SITE_CONTACT_PHONE_WA = SITE_CONTACT_PHONE_E164.replace('+', '');

export function siteContactTelHref(phoneDisplay: string) {
  return `tel:${phoneDisplay.replace(/\s/g, '')}`;
}
