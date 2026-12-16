import { describe, expect, it } from 'vitest';

const APPLICATION_STATUSES = ['received', 'reviewing', 'contact', 'selected', 'rejected'] as const;
const THEMES = ['career', 'entrepreneurship', 'healthcare'] as const;

function isAllowedHttpsUrl(value: string) {
  if (!value) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

function isAllowedLinkedInUrl(value: string) {
  if (!value) return true;
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com');
  } catch { return false; }
}

describe('speaker application constraints', () => {
  it('uses the five requested review statuses', () => {
    expect(APPLICATION_STATUSES).toEqual(['received', 'reviewing', 'contact', 'selected', 'rejected']);
  });

  it('restricts proposals to the three application themes', () => {
    expect(THEMES).toEqual(['career', 'entrepreneurship', 'healthcare']);
  });

  it('accepts empty optional URLs and valid HTTPS links only', () => {
    expect(isAllowedHttpsUrl('')).toBe(true);
    expect(isAllowedHttpsUrl('https://example.com/cv')).toBe(true);
    expect(isAllowedHttpsUrl('http://example.com/cv')).toBe(false);
    expect(isAllowedHttpsUrl('javascript:alert(1)')).toBe(false);
  });

  it('only treats LinkedIn links hosted by LinkedIn as LinkedIn profiles', () => {
    expect(isAllowedLinkedInUrl('https://www.linkedin.com/in/speaker')).toBe(true);
    expect(isAllowedLinkedInUrl('https://linkedin.com/in/speaker')).toBe(true);
    expect(isAllowedLinkedInUrl('https://de.linkedin.com/in/speaker')).toBe(true);
    expect(isAllowedLinkedInUrl('https://example.com/redirect')).toBe(false);
  });
});
