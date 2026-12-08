import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Warning } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";
import { ArticleBody } from "@/components/article/article-body";
import { ArticleDetailHero } from "@/components/article/article-detail-hero";
import { ArticleToc } from "@/components/article/article-toc";
import { PopularArticles } from "@/components/article/popular-articles";
import { RelatedArticles } from "@/components/article/related-articles";
import { ShareArticle } from "@/components/article/share-article";
import { NewsletterSection } from "@/components/home/newsletter-section";
import { extractArticleHeadings } from "@/lib/articles/toc";
import { estimateReadingMinutes, getArticleBySlug, getHomeArticles } from "@/server/dal/articles";

/**
 * مسیر داینامیک است و هدر از usePathname استفاده میکند؛ بدون opt-out در زمان
 * prerender مشخص نیست، بنابراین مثل صفحهٔ محصول instant=false میگذاریم.
 */
export const instant = false;

/** صفحهٔ جزئیات مقاله: متن‌ها از دیتابیس و تمام برچسب‌ها از فایل ترجمه می‌آیند. */
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("article");
  const result = await getArticleBySlug(slug, locale);

  if (result.status === "error") {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl border border-border bg-surface px-6 py-14 text-center">
          <div className="mb-1 flex h-16 w-16 items-center justify-center rounded-2xl bg-error-bg text-error-text">
            <Warning className="h-8 w-8" aria-hidden />
          </div>
          <h1 className="text-xl font-bold text-foreground">{t("errorTitle")}</h1>
          <p className="text-sm leading-6 text-text-secondary">{t("errorHint")}</p>
          <Link
            href={`/blog/${encodeURIComponent(slug)}`}
            className="mt-2 inline-flex h-11 items-center justify-center rounded-full border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:border-border-strong hover:text-primary-text"
          >
            {t("retry")}
          </Link>
        </div>
      </main>
    );
  }

  const article = result.article;
  if (!article) notFound();

  const dir = locale === "fa" ? "rtl" : "ltr";
  const content = article.body || article.excerpt;
  const headings = extractArticleHeadings(article.body);
  const popular = (await getHomeArticles(locale)).articles
    .filter((item) => item.slug !== article.slug)
    .sort((a, b) => b.popularity - a.popularity || b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);
  const relatedCategorySlug = article.categories[0]?.slug ?? null;

  return (
    <main>
      <ArticleDetailHero article={article} readingMinutes={estimateReadingMinutes(article.body)} dir={dir} />
      <div className="mx-auto max-w-[90rem] px-3 py-8 xs:px-4 sm:px-6 sm:py-10">
        <div className="grid gap-4 lg:gap-8 md:grid-cols-[minmax(0,1fr)_15rem] lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start 2xl:grid-cols-[minmax(0,1fr)_21rem]">
                     <ArticleToc headings={headings} className=" md:hidden" />

          <article aria-labelledby="article-hero-title" className="min-w-0">
            {article.coverImageUrl && (
              <figure className="aspect-[16/9] sm:aspect-[21/9] max-h-80 mb-6 overflow-hidden rounded-2xl border border-border bg-surface-secondary">
                <div className="relative  size-full">
                  <Image
                    src={article.coverImageUrl}
                    alt={article.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 760px"
                    className="object-cover"
                  />
                </div>
              </figure>
            )}
            {article.body ? (
              <ArticleBody content={article.body} />
            ) : (
              content && (
                <p className="whitespace-pre-line text-sm leading-7 text-text-secondary sm:text-base sm:leading-8">{content}</p>
              )
            )}
          </article>
          <aside className="flex flex-col sm:flex-row items-stretch min-w-0 sm:items-start md:items-stretch md:flex-col gap-4 md:self-stretch">
            {/* فقط فهرست می‌چسبد؛ اگر کل ستون (اشتراک و محبوب‌ها) چسبان باشد، با متن‌های کوتاه فهرست هم از دید خارج می‌شود. */}
            <div className="relative z-10 hidden md:sticky md:top-24 md:block">
              <ArticleToc headings={headings} className="" />
            </div>
            <ShareArticle title={article.title} />
            <PopularArticles articles={popular} locale={locale} />
          </aside>
        </div>
      </div>
      <RelatedArticles articles={article.related} categorySlug={relatedCategorySlug} locale={locale} dir={dir} />
      <NewsletterSection dir={dir} locale={locale} />
    </main>
  );
}
