export function removeEnDash(value: string): string;
export function removeEnDash(value: null): null;
export function removeEnDash(value: string | null): string | null;
export function removeEnDash(value: string | null): string | null {
  return value?.replace(/\u2013/g, '-') ?? null;
}
