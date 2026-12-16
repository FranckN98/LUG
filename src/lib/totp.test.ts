import { describe, expect, it } from 'vitest';
import { base32Decode, base32Encode, currentStep, generateTotpSecret, otpauthUri, totpCode, verifyTotp } from './totp';

// RFC 6238, appendix B (SHA-1 secret "12345678901234567890"), 8-digit codes.
const RFC_SECRET = Buffer.from('12345678901234567890');
const VECTORS: Array<[number, string]> = [
  [59, '94287082'],
  [1111111109, '07081804'],
  [1111111111, '14050471'],
  [1234567890, '89005924'],
  [2000000000, '69279037'],
];

describe('TOTP', () => {
  it.each(VECTORS)('matches the RFC 6238 test vector at t=%i', (t, expected) => {
    expect(totpCode(RFC_SECRET, Math.floor(t / 30), 8)).toBe(expected);
  });

  it('round-trips base32', () => {
    expect(base32Decode(base32Encode(RFC_SECRET)).equals(RFC_SECRET)).toBe(true);
    expect(base32Encode(RFC_SECRET)).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
  });

  it('accepts the current code and its neighbours, not older ones', () => {
    const secret = generateTotpSecret();
    const now = 1_800_000_000_000;
    const step = currentStep(now);
    expect(verifyTotp(secret, totpCode(secret, step), { nowMs: now })).toBe(step);
    expect(verifyTotp(secret, totpCode(secret, step - 1), { nowMs: now })).toBe(step - 1);
    expect(verifyTotp(secret, totpCode(secret, step + 1), { nowMs: now })).toBe(step + 1);
    expect(verifyTotp(secret, totpCode(secret, step - 2), { nowMs: now })).toBeNull();
  });

  it('refuses a code that was already used', () => {
    const secret = generateTotpSecret();
    const now = 1_800_000_000_000;
    const step = currentStep(now);
    expect(verifyTotp(secret, totpCode(secret, step), { nowMs: now, lastStep: step })).toBeNull();
  });

  it('refuses malformed input', () => {
    const secret = generateTotpSecret();
    expect(verifyTotp(secret, '12345')).toBeNull();
    expect(verifyTotp(secret, 'abcdef')).toBeNull();
    expect(verifyTotp(secret, '')).toBeNull();
  });

  it('accepts a code typed with a space', () => {
    const secret = generateTotpSecret();
    const now = 1_800_000_000_000;
    const code = totpCode(secret, currentStep(now));
    expect(verifyTotp(secret, `${code.slice(0, 3)} ${code.slice(3)}`, { nowMs: now })).not.toBeNull();
  });

  it('builds the otpauth link authenticator apps scan', () => {
    const uri = otpauthUri('JBSWY3DPEHPK3PXP', 'ryan@example.com');
    expect(uri.startsWith('otpauth://totp/')).toBe(true);
    expect(uri).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(uri).toContain('period=30');
  });
});
