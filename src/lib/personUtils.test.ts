import { describe, expect, it } from 'vitest';
import { cleanPersonName, isValidEmail, normalizeEmail } from './personUtils';

describe('person field validation', () => {
  it('accepts real names, rejects markup and digits', () => {
    expect(cleanPersonName("  Jean-Éric   N'Gami ")).toBe("Jean-Éric N'Gami");
    expect(cleanPersonName('Zoë')).toBe('Zoë');
    expect(cleanPersonName('<script>')).toBeNull();
    expect(cleanPersonName('R2D2')).toBeNull();
    expect(cleanPersonName('   ')).toBeNull();
    expect(cleanPersonName('a'.repeat(61))).toBeNull();
  });

  it('validates e-mail addresses after normalisation', () => {
    expect(normalizeEmail('  Foo@Bar.COM ')).toBe('foo@bar.com');
    expect(isValidEmail('foo@bar.com')).toBe(true);
    expect(isValidEmail('foo@bar')).toBe(false);
    expect(isValidEmail('foo bar@x.com')).toBe(false);
    expect(isValidEmail('<a>@x.com')).toBe(false);
  });
});
