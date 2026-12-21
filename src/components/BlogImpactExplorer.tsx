'use client';

import { useMemo, useState } from 'react';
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
    search: string;
    searchPlaceholder: string;
    all: string;
    featured: string;
    readMore: string;
    noResults: string;
    clear: string;
    archive: string;
  };
};

const DATE_LOCALE: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE' };

function displayDate(post: BlogListingItem, locale: Locale) {
  return new Date(post.publishedAt ?? post.createdAt).toLocaleDateString(DATE_LOCALE[locale], {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

export function BlogImpactExplorer({ locale, posts, labels }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const categories = useMemo(
    () => Array.from(new Set(posts.map((post) => post.category?.trim()).filter((value): value is string => !!value))),
    [posts],
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    return posts.filter((post) => {
      const matchesCategory = !category || post.category === category;
      const haystack = `${post.title} ${post.excerpt} ${post.category ?? ''} ${post.author}`.toLocaleLowerCase(locale);
      return matchesCategory && (!needle || haystack.includes(needle));
    });
  }, [category, locale, posts, query]);

  const featured = filtered[0];
  const morePosts = filtered.slice(1);

  return (
    <div>
      <div className="mb-10 flex flex-col gap-5 border-b border-[#ded8cd] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex-1">
          <label htmlFor="blog-search" className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[#61584e]">
            {labels.search}
          </label>
          <div className="flex max-w-xl items-center gap-3 border-b-2 border-[#8c1a1a] py-2 focus-within:border-[#b52828]">
            <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-[#8c1a1a]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="11" cy="11" r="7" strokeWidth="1.8" /><path d="m16 16 4 4" strokeWidth="1.8" />
            </svg>
            <input
              id="blog-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-base text-[#231c17] outline-none placeholder:text-[#81786e]"
            />
            {query && <button type="button" onClick={() => setQuery('')} className="text-sm font-semibold text-[#8c1a1a] hover:underline">{labels.clear}</button>}
          </div>
        </div>
        {categories.length > 0 && (
          <nav aria-label={labels.archive} className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setCategory('')} aria-pressed={!category} className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a] ${!category ? 'border-[#8c1a1a] bg-[#8c1a1a] text-white' : 'border-[#c9c1b5] text-[#4c433b] hover:border-[#8c1a1a]'}`}>
              {labels.all}
            </button>
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a] ${category === item ? 'border-[#8c1a1a] bg-[#8c1a1a] text-white' : 'border-[#c9c1b5] text-[#4c433b] hover:border-[#8c1a1a]'}`}>
                {item}
              </button>
            ))}
          </nav>
        )}
      </div>

      {!featured ? (
        <div className="border-y border-[#ded8cd] py-16 text-center">
          <p className="font-display text-2xl font-bold text-[#271f19]">{labels.noResults}</p>
          <button type="button" onClick={() => { setQuery(''); setCategory(''); }} className="mt-3 text-sm font-semibold text-[#8c1a1a] underline underline-offset-4">{labels.clear}</button>
        </div>
      ) : (
        <>
          <Link href={`/${locale}/blog-impact/${featured.id}`} className="group grid overflow-hidden border-y border-[#ded8cd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a] lg:grid-cols-[1.05fr_0.95fr]">
            <div className="order-2 flex flex-col justify-center py-7 lg:order-1 lg:py-12 lg:pr-12">
              <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8c1a1a]">
                <span>{labels.featured}</span>
                {featured.category && <><span aria-hidden="true" className="text-[#a99c8c]">/</span><span>{featured.category}</span></>}
              </p>
              <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.035em] text-[#211b17] transition-colors group-hover:text-[#8c1a1a] sm:text-4xl lg:text-5xl">
                {featured.title}
              </h2>
              {featured.excerpt && <p className="mt-5 max-w-2xl text-lg leading-8 text-[#554c43]">{featured.excerpt}</p>}
              <p className="mt-6 text-sm text-[#70675e]">{featured.author} <span aria-hidden="true">·</span> {displayDate(featured, locale)} <span aria-hidden="true">·</span> {featured.readingTime}</p>
              <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#8c1a1a]">{labels.readMore}<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></span>
            </div>
            <div className="order-1 flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#eee9e1] lg:order-2 lg:aspect-auto lg:min-h-[25rem]">
              {featured.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={getBlogCoverImageSrc(featured.coverImage) ?? featured.coverImage} alt="" className="h-full max-h-[38rem] w-full object-contain" />
              ) : <div className="h-full w-full bg-[#f0ece5]" />}
            </div>
          </Link>

          {morePosts.length > 0 && (
            <section aria-label={labels.archive} className="pt-10">
              <div className="mb-5 flex items-center justify-between border-b border-[#ded8cd] pb-3">
                <h3 className="font-display text-xl font-bold text-[#271f19]">{labels.archive}</h3>
                <span className="text-sm tabular-nums text-[#70675e]">{filtered.length}</span>
              </div>
              <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
                {morePosts.map((post) => (
                  <Link key={post.id} href={`/${locale}/blog-impact/${post.id}`} className="group flex min-w-0 flex-col border-b border-[#ded8cd] py-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a]">
                    <div className="mb-4 flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#eee9e1]">
                      {post.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={getBlogCoverImageSrc(post.coverImage) ?? post.coverImage} alt="" loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
                      ) : <div className="h-full w-full bg-[#f0ece5]" />}
                    </div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#8c1a1a]">{post.category || labels.archive}</p>
                    <h4 className="font-display text-xl font-bold leading-snug text-[#251e19] transition-colors group-hover:text-[#8c1a1a]">{post.title}</h4>
                    {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#62594f]">{post.excerpt}</p>}
                    <p className="mt-4 text-xs text-[#70675e]">{post.author} <span aria-hidden="true">·</span> {displayDate(post, locale)} <span aria-hidden="true">·</span> {post.readingTime}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}