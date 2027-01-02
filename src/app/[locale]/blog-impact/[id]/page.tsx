import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getBlogCoverImageSrc } from '@/lib/blogCoverImage';
import { prisma } from '@/lib/prisma';
import { BlogPostActions } from '@/components/BlogPostActions';
import { BlogArticleBody, parseBlogMarkdown } from '@/components/BlogArticleContent';
import { BlogReadingProgress } from '@/components/BlogReadingProgress';
import { formatReadingTime } from '@/lib/readingTime';
import { buildPageMetadata } from '@/lib/seo';
import { pickBlogTranslation } from '@/lib/blogTranslation';
import { removeEnDash } from '@/lib/removeEnDash';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const COPY: Record<Locale, { back: string; updated: string; contents: string; related: string; readMore: string }> = {
  fr: { back: '← Retour au Blog', updated: 'Mis à jour le', contents: 'Dans cet article', related: 'À lire aussi', readMore: 'Lire l’article' },
  en: { back: '← Back to Blog', updated: 'Updated', contents: 'In this article', related: 'Read next', readMore: 'Read story' },
  de: { back: '← Zurück zum Blog', updated: 'Aktualisiert am', contents: 'In diesem Artikel', related: 'Mehr entdecken', readMore: 'Weiterlesen' },
};

function buildExcerpt(body: string, max = 180): string {
  const stripped = body
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#>~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length <= max) return stripped;
  return stripped.slice(0, max).replace(/\s+\S*$/, '') + '…';
}

function formatArticleDate(date: Date, locale: Locale) {
  const localeCode = locale === 'de' ? 'de-DE' : locale === 'en' ? 'en-GB' : 'fr-FR';
  return new Intl.DateTimeFormat(localeCode, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Berlin',
  }).format(date);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const loc = (locale === 'de' || locale === 'en' || locale === 'fr' ? locale : 'en') as Locale;
  const post = await prisma.blogPost.findUnique({ where: { id }, include: { translations: true } }).catch(() => null);
  if (!post || !post.published || (post.publishedAt && post.publishedAt.getTime() > Date.now())) {
    return buildPageMetadata(loc, `/blog-impact/${id}`, { title: 'Article', description: '', noindex: true });
  }
  const translation = pickBlogTranslation(post, loc);
  const cover = getBlogCoverImageSrc(post.coverImage);
  return buildPageMetadata(loc, `/blog-impact/${id}`, {
    title: removeEnDash(translation.metaTitle ?? translation.title),
    description: removeEnDash(translation.metaDescription ?? translation.excerpt ?? buildExcerpt(translation.body)),
    image: cover ?? undefined,
    imageAlt: removeEnDash(translation.title),
  });
}

export default async function ArticlePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const loc = (locale === 'de' || locale === 'en' || locale === 'fr' ? locale : 'en') as Locale;
  const labels = COPY[loc];
  const post = await prisma.blogPost.findUnique({ where: { id }, include: { translations: true } });
  if (!post || !post.published || (post.publishedAt && post.publishedAt.getTime() > Date.now())) notFound();

  const translation = pickBlogTranslation(post, loc);
  const coverImageSrc = getBlogCoverImageSrc(post.coverImage);
  const { blocks, headings } = parseBlogMarkdown(translation.body);
  const publishedDate = post.publishedAt ?? post.createdAt;
  const hasMeaningfulUpdate = post.updatedAt.getTime() > publishedDate.getTime() + 60_000;
  const relatedPosts = post.category
    ? await prisma.blogPost.findMany({
        where: {
          id: { not: post.id },
          category: post.category,
          published: true,
          OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 3,
        include: { translations: true },
      }).catch(() => [])
    : [];

  return (
    <div className="bg-white text-[#28221d]">
      <BlogReadingProgress />
      <header className="bg-[#faf8f4]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-24 sm:px-6 sm:pb-12 sm:pt-28">
          <Link href={`/${loc}/blog-impact`} className="inline-flex rounded-sm text-sm font-semibold text-[#8c1a1a] underline decoration-[#8c1a1a]/35 underline-offset-4 hover:decoration-[#8c1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8c1a1a]">
            {labels.back}
          </Link>
          <div className="mx-auto mt-10 max-w-4xl">
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8c1a1a]">
              {post.category && <span>{removeEnDash(post.category)}</span>}
              {post.category && <span aria-hidden="true" className="text-[#b0a698]">/</span>}
              <span>{formatReadingTime(translation.body, loc)}</span>
            </div>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-[-0.04em] text-[#211b17] sm:text-5xl lg:text-6xl">
              {removeEnDash(translation.title)}
            </h1>
            {translation.excerpt && <p className="mt-6 max-w-3xl text-lg leading-8 text-[#554c43] sm:text-xl">{removeEnDash(translation.excerpt)}</p>}
            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#62594f]">
              <Image src="/icon.png" alt="Level Up in Germany" width={32} height={32} className="h-8 w-8 rounded-full bg-white p-1.5 object-contain shadow-sm" />
              <span className="font-semibold text-[#342a22]">{removeEnDash(post.author)}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={publishedDate.toISOString()}>{formatArticleDate(publishedDate, loc)}</time>
              {hasMeaningfulUpdate && <>
                <span aria-hidden="true">·</span>
                <span>{labels.updated} <time dateTime={post.updatedAt.toISOString()}>{formatArticleDate(post.updatedAt, loc)}</time></span>
              </>}
            </div>
          </div>
        </div>
        {coverImageSrc && <figure className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-12">
          <div className="flex aspect-video items-center justify-center overflow-hidden bg-[#eee9e1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverImageSrc} alt={removeEnDash(translation.title)} fetchPriority="high" className="h-full max-h-[76vh] w-full object-contain" />
          </div>
        </figure>}
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[14rem_minmax(0,46rem)] lg:justify-center lg:gap-16">
        <aside className="min-w-0 lg:pt-2">
          {headings.length > 1 && <>
            <details className="group rounded-lg border-y border-[#ded8cd] py-3 lg:hidden">
              <summary className="cursor-pointer list-none text-sm font-semibold text-[#362c24] marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8c1a1a]">{labels.contents}<span aria-hidden="true" className="float-right text-[#8c1a1a] group-open:rotate-180">⌄</span></summary>
              <nav aria-label={labels.contents} className="mt-3 space-y-2 border-l border-[#d6cbbd] pl-3">
                {headings.map((heading) => <a key={heading.id} href={`#${heading.id}`} className={`block text-sm leading-5 text-[#5b5147] hover:text-[#8c1a1a] ${heading.level === 3 ? 'pl-3' : ''}`}>{heading.text}</a>)}
              </nav>
            </details>
            <div className="sticky top-24 hidden lg:block">
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#8c1a1a]">{labels.contents}</p>
              <nav aria-label={labels.contents} className="space-y-3 border-l border-[#d6cbbd] pl-4">
                {headings.map((heading) => <a key={heading.id} href={`#${heading.id}`} className={`block text-sm leading-5 text-[#5b5147] hover:text-[#8c1a1a] ${heading.level === 3 ? 'pl-3' : ''}`}>{heading.text}</a>)}
              </nav>
            </div>
          </>}
        </aside>

        <article className="min-w-0">
          <div className="max-w-[46rem]">
            <BlogArticleBody blocks={blocks} />
          </div>
          <BlogPostActions postId={post.id} postTitle={removeEnDash(translation.title)} initialLikes={post.likes} initialShares={post.shares} locale={loc} />
        </article>
      </main>

      {relatedPosts.length > 0 && <section className="border-t border-[#ded8cd] bg-[#faf8f4] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="mb-6 font-display text-2xl font-bold text-[#251e19]">{labels.related}</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {relatedPosts.map((related) => {
              const relatedTranslation = pickBlogTranslation(related, loc);
              return <Link key={related.id} href={`/${loc}/blog-impact/${related.id}`} className="group border-t-2 border-[#8c1a1a] py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c1a1a]">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#8c1a1a]">{removeEnDash(related.category)}</p>
                <h3 className="font-display text-xl font-bold leading-snug text-[#251e19] group-hover:text-[#8c1a1a]">{removeEnDash(relatedTranslation.title)}</h3>
                <span className="mt-3 inline-block text-sm font-semibold text-[#8c1a1a]">{labels.readMore} →</span>
              </Link>;
            })}
          </div>
        </div>
      </section>}
    </div>
  );
}