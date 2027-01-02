import type { ReactNode } from 'react';

export type BlogHeading = { id: string; text: string; level: 2 | 3 };

type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; id: string; text: string; level: 2 | 3 }
  | { type: 'image'; src: string; alt: string; caption: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'rule' };

export function parseBlogMarkdown(source: string): { blocks: Block[]; headings: BlogHeading[] } {
  const lines = source.replace(/\u2013/g, '-').replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  const headings: BlogHeading[] = [];
  const seenIds = new Map<string, number>();
  let index = 0;

  const headingId = (text: string) => {
    const base = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    const count = seenIds.get(base) ?? 0;
    seenIds.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  };
  const isBlockStart = (line: string) => /^(#{1,3})\s+|^>\s?|^[-*]\s+|^\d+[.)]\s+|^([-*_])\1\1\s*$|^!\[[^\]]*\]\(/.test(line.trim());

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const text = headingMatch[2].trim();
      const level: 2 | 3 = headingMatch[1].length === 1 ? 2 : 3;
      const item = { id: headingId(text), text, level };
      headings.push(item);
      blocks.push({ type: 'heading', ...item });
      index += 1;
      continue;
    }

    const legacyHeading = line.match(/^\*\*(.+)\*\*$/);
    if (legacyHeading && !legacyHeading[1].includes('**')) {
      const text = legacyHeading[1].trim();
      const item = { id: headingId(text), text, level: 2 as const };
      headings.push(item);
      blocks.push({ type: 'heading', ...item });
      index += 1;
      continue;
    }

    const imageMatch = line.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/);
    if (imageMatch) {
      blocks.push({ type: 'image', alt: imageMatch[1], src: imageMatch[2], caption: imageMatch[3] ?? '' });
      index += 1;
      continue;
    }

    if (/^([-*_])\1\1\s*$/.test(line)) {
      blocks.push({ type: 'rule' });
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
        quote.push(lines[index].trim().replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }

    const listMatch = line.match(/^([-*]|\d+[.)])\s+(.+)$/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const items: string[] = [];
      while (index < lines.length) {
        const itemMatch = lines[index].trim().match(/^([-*]|\d+[.)])\s+(.+)$/);
        if (!itemMatch || /^\d/.test(itemMatch[1]) !== ordered) break;
        items.push(itemMatch[2]);
        index += 1;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index].trim())) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
  }

  return { blocks, headings };
}

function safeHref(value: string) {
  const trimmed = value.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) return trimmed;
  return '#';
}

function renderInline(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  return text.split(pattern).filter(Boolean).map((part, index) => {
    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      return <strong key={index} className="font-semibold text-[#2a211b]">{part.slice(2, -2)}</strong>;
    }
    if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-[#eee9e1] px-1.5 py-0.5 text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const href = safeHref(link[2]);
      return <a key={index} href={href} className="font-medium text-[#8c1a1a] underline decoration-[#8c1a1a]/40 underline-offset-4 hover:decoration-[#8c1a1a]" rel={/^https?:/i.test(href) ? 'noreferrer' : undefined}>{link[1]}</a>;
    }
    return <span key={index}>{part}</span>;
  });
}

export function BlogArticleBody({ blocks }: { blocks: Block[] }) {
  return <>
    {blocks.map((block, index) => {
      if (block.type === 'heading') {
        return block.level === 2
          ? <h2 id={block.id} key={index} className="scroll-mt-24 mb-5 mt-14 font-display text-3xl font-bold leading-tight tracking-tight text-[#231c17] sm:text-4xl">{renderInline(block.text)}</h2>
          : <h3 id={block.id} key={index} className="scroll-mt-24 mb-4 mt-10 font-display text-2xl font-bold leading-tight text-[#2a211b]">{renderInline(block.text)}</h3>;
      }
      if (block.type === 'image') {
        return <figure key={index} className="my-10">
          <a href={safeHref(block.src)} target="_blank" rel="noreferrer" aria-label={`${block.alt || 'Image'} — ouvrir dans un nouvel onglet`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={safeHref(block.src)} alt={block.alt} loading="lazy" className="mx-auto h-auto max-h-[82vh] w-auto max-w-full object-contain" />
          </a>
          {(block.caption || block.alt) && <figcaption className="mx-auto mt-3 max-w-2xl text-center text-sm leading-6 text-[#62594f]">{block.caption || block.alt}</figcaption>}
        </figure>;
      }
      if (block.type === 'quote') {
        return <blockquote key={index} className="my-9 border-l-4 border-[#8c1a1a] bg-[#f4f0e9] px-6 py-5 font-display text-xl leading-8 text-[#382c23] sm:text-2xl">{renderInline(block.text)}</blockquote>;
      }
      if (block.type === 'list') {
        const List = block.ordered ? 'ol' : 'ul';
        return <List key={index} className={`my-6 space-y-2 pl-7 text-lg leading-[1.75] text-[#3f3933] marker:text-[#8c1a1a] ${block.ordered ? 'list-decimal' : 'list-disc'}`}>
          {block.items.map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInline(item)}</li>)}
        </List>;
      }
      if (block.type === 'rule') return <hr key={index} className="my-10 border-0 border-t border-[#ded8cd]" />;
      return <p key={index} className="mb-6 text-[1.125rem] leading-[1.8] text-[#3f3933] sm:text-[1.2rem]">{renderInline(block.text)}</p>;
    })}
  </>;
}