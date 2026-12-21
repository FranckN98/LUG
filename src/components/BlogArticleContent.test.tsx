import { describe, expect, it } from 'vitest';
import { parseBlogMarkdown } from './BlogArticleContent';

describe('parseBlogMarkdown', () => {
  it('keeps existing article paragraphs and recognizes legacy bold heading lines', () => {
    const result = parseBlogMarkdown('Introduction sur plusieurs\nlignes.\n\n**Mon intertitre**\n\nLa suite.');

    expect(result.headings).toEqual([{ id: 'mon-intertitre', text: 'Mon intertitre', level: 2 }]);
    expect(result.blocks.map((block) => block.type)).toEqual(['paragraph', 'heading', 'paragraph']);
    expect(result.blocks[0]).toMatchObject({ text: 'Introduction sur plusieurs lignes.' });
  });

  it('builds unique heading anchors and groups ordered and unordered lists', () => {
    const result = parseBlogMarkdown('## Parcours\n\n- Premier\n- Deuxième\n\n1. Étape\n2. Suite\n\n### Parcours');

    expect(result.headings.map(({ id, level }) => [id, level])).toEqual([
      ['parcours', 2],
      ['parcours-2', 3],
    ]);
    expect(result.blocks.filter((block) => block.type === 'list')).toEqual([
      { type: 'list', ordered: false, items: ['Premier', 'Deuxième'] },
      { type: 'list', ordered: true, items: ['Étape', 'Suite'] },
    ]);
  });

  it('supports quotes and image captions without cropping metadata', () => {
    const result = parseBlogMarkdown('> Une citation.\n\n![Portrait](https://example.com/photo.jpg "Crédit photo")');

    expect(result.blocks).toContainEqual({ type: 'quote', text: 'Une citation.' });
    expect(result.blocks).toContainEqual({
      type: 'image',
      alt: 'Portrait',
      src: 'https://example.com/photo.jpg',
      caption: 'Crédit photo',
    });
  });
});
