import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateEditorialDraft } from './editorialAi';

const blogResponse = {
  category: 'Impact',
  visualBrief: 'Une photo éditoriale de la communauté.',
  translations: Object.fromEntries(['fr', 'en', 'de'].map((locale) => [locale, {
    title: `Title ${locale}`,
    excerpt: `Excerpt ${locale}`,
    body: `Body ${locale}`,
    metaTitle: `Meta ${locale}`,
    metaDescription: `Description ${locale}`,
  }])),
};

const newsletterResponse = {
  visualBrief: 'Une image de couverture du PDF.',
  translations: Object.fromEntries(['fr', 'en', 'de'].map((locale) => [locale, {
    subject: `Subject ${locale}`,
    previewText: `Preview ${locale}`,
    titleText: `Title ${locale}`,
    bodyContent: `<p>Body ${locale}</p>`,
    ctaLabel: `CTA ${locale}`,
    footerNote: `Footer ${locale}`,
  }])),
};

describe('generateEditorialDraft', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns a complete, unpublished blog draft in all three locales', async () => {
    vi.stubEnv('EDITORIAL_AI_PROVIDER', 'openai');
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify(blogResponse) } }],
    }), { status: 200 })));

    const result = await generateEditorialDraft({
      type: 'blog', topic: 'Community impact', context: 'Verified facts only', category: '', visualNotes: '',
    });

    expect(result.provider).toBe('openai');
    expect(result).toMatchObject({ category: 'Impact', translations: { fr: { title: 'Title fr' }, en: { title: 'Title en' }, de: { title: 'Title de' } } });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('returns a multilingual newsletter draft without sending it', async () => {
    vi.stubEnv('EDITORIAL_AI_PROVIDER', 'openai');
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify(newsletterResponse) } }],
    }), { status: 200 })));

    const result = await generateEditorialDraft({
      type: 'newsletter', topic: 'PDF available', context: 'PDF: /downloads/event.pdf', ctaUrl: '/downloads/event.pdf', visualNotes: '',
    });

    expect(result.provider).toBe('openai');
    expect(result).toMatchObject({ translations: { fr: { subject: 'Subject fr', bodyContent: '<p>Body fr</p>' }, en: { subject: 'Subject en' }, de: { subject: 'Subject de' } } });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('fails with a clear setup message when no API key is configured', async () => {
    vi.stubEnv('EDITORIAL_AI_PROVIDER', 'openai');
    vi.stubEnv('OPENAI_API_KEY', '');
    await expect(generateEditorialDraft({
      type: 'blog', topic: 'Topic', context: '', category: '', visualNotes: '',
    })).rejects.toThrow('OPENAI_API_KEY');
  });
});