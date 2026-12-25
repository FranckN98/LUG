'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { getBlogCoverImageSrc } from '@/lib/blogCoverImage';
import type { Locale } from '@/i18n/config';

export type BlogListingItem = {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  author: string;
  category: string | null;
  coverImage: string | null;
  publishedAt: string | null;
  createdAt: string;
  readingTime: string;
};

type Props = {
  locale: Locale;
  posts: BlogListingItem[];
  labels: {
    all: string;
    featured: string;
    readMore: string;
    noResults: string;
    clear: string;
    archive: string;
    openImage: string;
  };
};

const DATE_LOCALE: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE' };
const CLOSE_LABEL: Record<Locale, string> = { fr: 'Fermer l’image', en: 'Close image', de: 'Bild schließen' };

function displayDate(post: BlogListingItem, locale: Locale) {
  return new Date(post.publishedAt ?? post.createdAt).toLocaleDateString(DATE_LOCALE[locale], {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

function ZoomButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="absolute bottom-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#1d1713]/85 text-white shadow-sm ring-1 ring-white/70 transition hover:bg-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
  >
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="10.8" cy="10.8" r="6.5" strokeWidth="1.8" /><path d="m16 16 4 4M10.8 7.8v6m-3-3h6" strokeWidth="1.8" />
    </svg>
  </button>;
}

export function BlogImpactExplorer({ locale, posts, labels }: Props) {
  const [category, setCategory] = useState('');
  const [selectedImage, setSelectedImage] = useState<{ src: string; alt: string } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const categories = useMemo(
    () => Array.from(new Set(posts.map((post) => post.category?.trim()).filter((value): value is string => !!value))),
    [posts],
  );
  const filtered = useMemo(
    () => posts.filter((post) => !category || post.category === category),
    [category, posts],
  );
  const featured = filtered[0];
  const morePosts = filtered.slice(1);

  useEffect(() => {
    if (!selectedImage) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedImage(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [selectedImage]);

  return (
    <div>
      {categories.length > 1 && <nav aria-label={labels.archive} className="mb-7 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setCategory('')} aria-pressed={!category} className={`rounded-full border px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a] ${!category ? 'border-[#8c1a1a] bg-[#8c1a1a] text-white' : 'border-[#c9c1b5] text-[#4c433b] hover:border-[#8c1a1a]'}`}>
          {labels.all}
        </button>
        {categories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`rounded-full border px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a] ${category === item ? 'border-[#8c1a1a] bg-[#8c1a1a] text-white' : 'border-[#c9c1b5] text-[#4c433b] hover:border-[#8c1a1a]'}`}>
          {item}
        </button>)}
      </nav>}

      {!featured ? (
        <div className="border-y border-[#ded8cd] py-16 text-center">
          <p className="font-display text-2xl font-bold text-[#271f19]">{labels.noResults}</p>
          {category && <button type="button" onClick={() => setCategory('')} className="mt-3 text-sm font-semibold text-[#8c1a1a] underline underline-offset-4">{labels.clear}</button>}
        </div>
      ) : <>
        <article className="grid items-center gap-6 border-y border-[#ded8cd] py-5 sm:gap-9 sm:py-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div className="relative min-w-0 overflow-hidden bg-[#eee9e1]">
            {featured.coverImage ? <>
              {/* Keep the complete source visible; do not crop portraits or posters. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={getBlogCoverImageSrc(featured.coverImage) ?? featured.coverImage} alt="" fetchPriority="high" className="block h-auto max-h-[44rem] w-full object-contain" />
              <ZoomButton label={`${labels.openImage}: ${featured.title}`} onClick={() => setSelectedImage({ src: getBlogCoverImageSrc(featured.coverImage) ?? featured.coverImage!, alt: featured.title })} />
            </> : <div className="aspect-[4/3]" />}
          </div>
          <div className="flex min-w-0 flex-col justify-center py-1 lg:py-5">
            <p className="mb-3 w-fit rounded-full border border-[#8c1a1a]/15 bg-[#8c1a1a]/[0.06] px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#8c1a1a]">
              {featured.category || labels.featured}
            </p>
            <Link href={`/${locale}/blog-impact/${featured.id}`} className="group rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a]">
              <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.035em] text-[#211b17] transition-colors group-hover:text-[#8c1a1a] sm:text-4xl lg:text-5xl">{featured.title}</h2>
            </Link>
            {featured.excerpt && <p className="mt-4 line-clamp-3 text-base leading-7 text-[#554c43] sm:text-lg">{featured.excerpt}</p>}
            <p className="mt-5 text-sm text-[#70675e]">{featured.author} <span aria-hidden="true">·</span> {displayDate(featured, locale)} <span aria-hidden="true">·</span> {featured.readingTime}</p>
            <Link href={`/${locale}/blog-impact/${featured.id}`} className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-bold text-[#8c1a1a] underline decoration-[#8c1a1a]/35 underline-offset-4 hover:decoration-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a]">
              {labels.readMore}<span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>

        {morePosts.length > 0 && <section aria-label={labels.archive} className="pt-9 sm:pt-12">
          <div className="mb-4 flex items-center justify-between border-b border-[#ded8cd] pb-3">
            <h3 className="font-display text-xl font-bold text-[#271f19]">{labels.archive}</h3>
            <span className="text-sm tabular-nums text-[#70675e]">{filtered.length}</span>
          </div>
          <div className="grid items-stretch gap-5 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
            {morePosts.map((post) => {
              const src = post.coverImage ? getBlogCoverImageSrc(post.coverImage) ?? post.coverImage : null;
              return <article key={post.id} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e5ded3] bg-white shadow-[0_8px_24px_rgba(39,31,25,0.045)] transition duration-200 hover:-translate-y-1 hover:border-[#c9a49a] hover:shadow-[0_16px_36px_rgba(39,31,25,0.09)]">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#eee9e1]">
                  {src ? <>
                    {/* Contain keeps editorial art and text posters fully visible in a consistent card frame. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" loading="lazy" className="block h-full w-full object-contain" />
                    <ZoomButton label={`${labels.openImage}: ${post.title}`} onClick={() => setSelectedImage({ src, alt: post.title })} />
                  </> : <span aria-hidden="true" className="font-display text-2xl font-bold tracking-tight text-[#8c1a1a]/35">Blog & Impact</span>}
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <p className="mb-3 w-fit rounded-full border border-[#8c1a1a]/15 bg-[#8c1a1a]/[0.06] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#8c1a1a]">{post.category || labels.archive}</p>
                  <Link href={`/${locale}/blog-impact/${post.id}`} className="rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a]">
                    <h4 className="font-display text-xl font-bold leading-snug text-[#251e19] transition-colors group-hover:text-[#8c1a1a]">{post.title}</h4>
                  </Link>
                  {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#62594f]">{post.excerpt}</p>}
                  <div className="mt-auto pt-5">
                    <p className="text-xs leading-5 text-[#70675e]">{post.author} <span aria-hidden="true">·</span> {displayDate(post, locale)} <span aria-hidden="true">·</span> {post.readingTime}</p>
                    <Link href={`/${locale}/blog-impact/${post.id}`} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#8c1a1a] underline decoration-[#8c1a1a]/30 underline-offset-4 hover:decoration-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a]">
                      {labels.readMore}<span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>;
            })}
          </div>
        </section>}
      </>}

      {selectedImage && <div role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedImage(null); }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 sm:p-6">
        <div role="dialog" aria-modal="true" aria-label={selectedImage.alt} tabIndex={-1} className="relative flex max-h-full max-w-full items-center justify-center outline-none">
          <button ref={closeRef} type="button" onClick={() => setSelectedImage(null)} aria-label={CLOSE_LABEL[locale]} className="absolute right-2 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-white ring-1 ring-white/70 hover:bg-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <svg aria-hidden="true" className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m6 6 12 12M18 6 6 18" strokeWidth="2" /></svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={selectedImage.src} alt={selectedImage.alt} className="max-h-[92vh] max-w-[96vw] object-contain" />
        </div>
      </div>}
    </div>
  );
}