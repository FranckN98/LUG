'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { BlogPostActions } from '@/components/BlogPostActions';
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
  likes: number;
  shares: number;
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
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function ZoomButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="absolute bottom-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#1d1713]/85 text-white shadow-sm ring-1 ring-white/70 transition hover:bg-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <circle cx="10.8" cy="10.8" r="6.5" strokeWidth="1.8" />
        <path d="m16 16 4 4M10.8 7.8v6m-3-3h6" strokeWidth="1.8" />
      </svg>
    </button>
  );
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
      {filtered.length === 0 ? (
        <div className="border-y border-[#ded8cd] py-16 text-center">
          <p className="font-display text-2xl font-bold text-[#271f19]">{labels.noResults}</p>
          {category && (
            <button type="button" onClick={() => setCategory('')} className="mt-3 text-sm font-semibold text-[#8c1a1a] underline underline-offset-4">
              {labels.clear}
            </button>
          )}
        </div>
      ) : (
        <div className="grid w-full min-w-0 max-w-full items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:gap-9">
          <aside className="sticky top-[4.5rem] z-20 h-fit w-full min-w-0 max-w-full rounded-xl border border-[#e8e1d7] bg-[#faf8f4]/95 px-3 py-2.5 shadow-sm backdrop-blur-md sm:static sm:rounded-2xl sm:bg-white sm:p-4 sm:shadow-[0_8px_24px_rgba(39,31,25,0.05)] lg:sticky lg:top-28 lg:p-5">
            <div className="mb-1.5 flex items-center justify-between gap-3 sm:mb-4">
              <div className="flex items-center gap-2 sm:block">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-[#8c1a1a]">{labels.featured}</p>
                <h2 className="hidden font-display text-xl font-bold text-[#271f19] sm:mt-1 sm:block">{labels.archive}</h2>
              </div>
              <span className="rounded-full bg-[#f7efe5] px-2.5 py-1 text-xs font-bold tabular-nums text-[#8c1a1a]">{filtered.length}</span>
            </div>
            {categories.length > 0 && (
              <nav aria-label={labels.archive} className="flex min-w-0 max-w-full gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:overflow-visible">
                <button
                  type="button"
                  onClick={() => setCategory('')}
                  aria-pressed={!category}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded-full px-3 py-1.5 text-left text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a] sm:rounded-xl sm:py-2.5 sm:text-sm ${!category ? 'bg-[#8c1a1a] text-white shadow-sm' : 'bg-white text-[#4c433b] hover:bg-[#f7f3ed] sm:bg-transparent'}`}
                >
                  <span>{labels.all}</span>
                  <span className={`text-xs tabular-nums ${!category ? 'text-white/75' : 'text-[#8b8177]'}`}>{posts.length}</span>
                </button>
                {categories.map((item) => {
                  const count = posts.filter((post) => post.category?.trim() === item).length;
                  const active = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={active}
                      className={`flex shrink-0 items-center justify-between gap-3 rounded-full px-3 py-1.5 text-left text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a] sm:rounded-xl sm:py-2.5 sm:text-sm ${active ? 'bg-[#8c1a1a] text-white shadow-sm' : 'bg-white text-[#4c433b] hover:bg-[#f7f3ed] sm:bg-transparent'}`}
                    >
                      <span className="max-w-[12rem] truncate">{item}</span>
                      <span className={`text-xs tabular-nums ${active ? 'text-white/75' : 'text-[#8b8177]'}`}>{count}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </aside>

          <section aria-label={labels.archive} className="w-full min-w-0 max-w-full">
            <div className="mb-4 flex items-end justify-between border-b border-[#ded8cd] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8c1a1a]">{labels.featured}</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#271f19]">{labels.archive}</h2>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold tabular-nums text-[#70675e] ring-1 ring-[#e5ded3]">{filtered.length}</span>
            </div>

            <div className="grid w-full min-w-0 max-w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 xl:gap-6">
            {filtered.map((post, index) => {
              const src = post.coverImage ? getBlogCoverImageSrc(post.coverImage) ?? post.coverImage : null;
              const initials = post.author.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase();
              const postDate = post.publishedAt ?? post.createdAt;
              return (
                <article
                  key={post.id}
                  className={`w-full min-w-0 max-w-full overflow-hidden rounded-[1.65rem] border bg-white shadow-[0_12px_34px_rgba(39,31,25,0.07)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_48px_rgba(39,31,25,0.12)] ${index === 0 ? 'border-[#d7b673]/70 ring-1 ring-[#d7b673]/20' : 'border-[#e8e1d7]'}`}
                >
                  <header className="flex w-full min-w-0 items-center gap-2 px-3 pb-2 pt-3 sm:gap-3 sm:px-5 sm:pb-3 sm:pt-5 xl:px-6">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8c1a1a] to-[#d27a28] text-[0.65rem] font-bold text-white shadow-sm sm:h-10 sm:w-10 sm:text-xs" aria-hidden="true">
                      {initials || 'LU'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#271f19] sm:text-sm">{post.author}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[0.62rem] text-[#81766b] sm:gap-x-2 sm:text-xs">
                        <time dateTime={postDate}>{displayDate(post, locale)}</time>
                        <span aria-hidden="true">·</span>
                        <span>{post.readingTime}</span>
                      </div>
                    </div>
                    <span className="max-w-[38%] shrink rounded-full bg-[#f7efe5] px-2 py-1 text-[0.55rem] font-bold uppercase tracking-[0.06em] text-[#8c1a1a] ring-1 ring-[#8c1a1a]/10 [overflow-wrap:anywhere] sm:max-w-[42%] sm:truncate sm:px-3 sm:py-1.5 sm:text-[0.65rem] sm:tracking-[0.1em]">
                      {post.category || labels.archive}
                    </span>
                  </header>

                  <div className="w-full min-w-0 px-3 pb-3 sm:px-5 sm:pb-4 xl:px-6">
                    <Link href={`/${locale}/blog-impact/${post.id}`} className="group rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a]">
                      <h3 className="line-clamp-2 [overflow-wrap:anywhere] font-display text-base font-bold leading-tight tracking-[-0.025em] text-[#211b17] transition-colors group-hover:text-[#8c1a1a] sm:text-xl xl:text-2xl">
                        {post.title}
                      </h3>
                    </Link>
                    {post.excerpt && <p className="mt-1.5 hidden min-w-0 [overflow-wrap:anywhere] line-clamp-2 text-sm leading-5 text-[#62594f] sm:block">{post.excerpt}</p>}
                  </div>

                  {src ? (
                    <div className="relative aspect-[4/3] w-full min-w-0 max-w-full overflow-hidden bg-[#eee9e1]">
                      <Link href={`/${locale}/blog-impact/${post.id}`} aria-label={`${labels.readMore}: ${post.title}`} className="flex h-full w-full items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8c1a1a]">
                        {/* Preserve full artwork in a consistent image frame. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={post.title} loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} className="block h-full w-full max-w-full object-contain" />
                      </Link>
                      <ZoomButton label={`${labels.openImage}: ${post.title}`} onClick={() => setSelectedImage({ src, alt: post.title })} />
                    </div>
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-[#2a1212] via-[#8c1a1a] to-[#d27a28] px-6 text-center font-display text-2xl font-bold text-white">
                      {post.category || 'Blog & Impact'}
                    </div>
                  )}

                  <div className="w-full min-w-0 px-3 pb-4 sm:px-5 sm:pb-5 xl:px-6">
                    <BlogPostActions
                      postId={post.id}
                      postTitle={post.title}
                      initialLikes={post.likes}
                      initialShares={post.shares}
                      locale={locale}
                      compact
                      shareUrl={`/${locale}/blog-impact/${post.id}`}
                    />
                    <Link href={`/${locale}/blog-impact/${post.id}`} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#8c1a1a]/[0.06] px-4 py-2 text-sm font-bold text-[#8c1a1a] transition hover:bg-[#8c1a1a]/[0.11] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a]">
                      {labels.readMore}<span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              );
            })}
            </div>
          </section>
        </div>
      )}

      {selectedImage && (
        <div role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedImage(null); }} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 sm:p-6">
          <div role="dialog" aria-modal="true" aria-label={selectedImage.alt} tabIndex={-1} className="relative flex max-h-full max-w-full items-center justify-center outline-none">
            <button ref={closeRef} type="button" onClick={() => setSelectedImage(null)} aria-label={CLOSE_LABEL[locale]} className="absolute right-2 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-white ring-1 ring-white/70 hover:bg-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <svg aria-hidden="true" className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m6 6 12 12M18 6 6 18" strokeWidth="2" /></svg>
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selectedImage.src} alt={selectedImage.alt} className="max-h-[92vh] max-w-[96vw] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}