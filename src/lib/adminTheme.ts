export type AdminTheme = 'light' | 'dark';

/** Cookie read by the admin layout, so the server renders the chosen theme (no flash). */
export const ADMIN_THEME_COOKIE = 'admin_theme';
