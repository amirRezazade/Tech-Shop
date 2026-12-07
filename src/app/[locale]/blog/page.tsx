import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Newspaper, Warning } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";
import { ArticlesHero } from "@/components/article/articles-hero";
import { ArticlesPagination } from "@/components/article/articles-pagination";
import { ArticlesSidebar } from "@/components/article/articles-sidebar";
import { ArticlesToolbar } from "@/components/article/articles-toolbar";
import { NewsletterSection } from "@/components/home/newsletter-section";
import { CategoryProductsPending } from "@/components/category/category-products-pending";
import { ArticleCard } from "@/components/shared/article-card";
import { FilterUiProvider } from "@/components/shared/filter-ui";
import { StateCard, stateLinkClass } from "@/components/shared/state-card";
import { ARTICLES_PAGE_SIZE, buildArticlesHref, clearArticleFilters, getArticlesTotalPages, parseArticlesParams, type RawArticlesParams } from "@/lib/articles-page/params";
import { getArticlesPage, getArticlesTotalCount } from "@/server/dal/articles-page";

/**
 * مسیر صفحه از searchParams استفاده می‌کند و هدر (لِی‌اوت) در چند Client
 * Component از usePathname استفاده می‌کند؛ پس pathname در زمان prerender
 * معلوم نیست و بدون این opt-out، ساختِ استاتیک شِل شکست می‌خورد.
 */
export const instant = false;

/**
 * فهرست مقاله‌ها (Server Component) — دو ستون:
 *  - کنار: جستجو و دسته‌بندی‌هایی که از سرور می‌آیند (با تعداد مقالهٔ هر دسته)
 *  - اصلی: «نمایش X از Y مقاله» + مرتب‌سازی، کارت‌های مقاله و صفحه‌بندی
 * فیلتر/جستجو/ترتیب/صفحه‌بندی در سرور روی دادهٔ کش‌شده انجام می‌شود؛ کلاینت
 * فقط پارامتر معتبر URL را می‌فرستد. خطا با پیام عمومی و دکمهٔ تلاش دوباره
 * می‌آید و کش نمی‌شود.
 */
export default async function ArticlesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<RawArticlesParams> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const dir = locale === "fa" ? "rtl" : "ltr";
  const total = await getArticlesTotalCount(locale);

  return (
    <main className="overflow-x-clip">
      <ArticlesHero total={total} dir={dir} />
      {/* provider بیرون از Suspense می‌ماند تا وضعیت انتظار با لود داده بعدی ریست نشود */}
      <FilterUiProvider>
        <Suspense fallback={<ArticlesBodySkeleton />}>
          <ArticlesListingSection locale={locale} searchParams={searchParams} />
        </Suspense>
      </FilterUiProvider>
      <NewsletterSection dir={dir} locale={locale} />
    </main>
  );
}

async function ArticlesListingSection({ locale, searchParams }: { locale: string; searchParams: Promise<RawArticlesParams> }) {
  const t = await getTranslations("article.list");
  const parsed = parseArticlesParams(await searchParams);

  const result = await getArticlesPage({ locale, filters: parsed.filters, sort: parsed.sort, page: parsed.page });

  if (result.status === "error" || !result.data) {
    return (
      <div className="mx-auto max-w-[90rem] px-3 py-8 xs:px-4 sm:px-6 sm:py-10">
        <StateCard
          icon={<Warning className="size-8" aria-hidden />}
          title={t("errorTitle")}
          hint={t("errorHint")}
          action={
            <Link href={buildArticlesHref(parsed)} className={stateLinkClass}>
              {t("retry")}
            </Link>
          }
        />
      </div>
    );
  }

  const data = result.data;
  const from = data.articles.length > 0 ? (parsed.page - 1) * ARTICLES_PAGE_SIZE + 1 : 0;
  const to = from > 0 ? from + data.articles.length - 1 : 0;

  return (
    <div className="mx-auto max-w-[90rem] px-3 py-8 xs:px-4 sm:px-6 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10">
        <ArticlesSidebar params={parsed} categories={data.categories} />

        <section aria-labelledby="articles-hero-title" className="flex min-w-0 flex-col">
          <ArticlesToolbar params={parsed} from={from} to={to} total={data.total} />

          <CategoryProductsPending id="articles-list">
            {data.articles.length === 0 ? (
              <StateCard
                icon={<Newspaper className="size-8" aria-hidden />}
                title={t("noResultsTitle")}
                hint={t("noResultsHint")}
                action={
                  <Link href={buildArticlesHref(clearArticleFilters(parsed))} scroll={false} className={stateLinkClass}>
                    {t("clearFilters")}
                  </Link>
                }
              />
            ) : (
              <>
                <ul className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] xs:grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] sm:grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] md:grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] lg:grid-cols-3 xl:grid-cols-4">
                  {data.articles.map((article) => (
                    <li key={article.slug} className="flex justify-center md:justify-start max-w-[280px]">
                      <ArticleCard slug={article.slug} title={article.title} coverUrl={article.coverUrl} excerpt={article.excerpt} category={article.categoryName} publishedAt={article.publishedAt} readingMinutes={article.readingMinutes} locale={locale} imageSizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 300px" />
                    </li>
                  ))}
                </ul>
                <ArticlesPagination params={parsed} totalPages={getArticlesTotalPages(data.total)} />
              </>
            )}
          </CategoryProductsPending>
        </section>
      </div>
    </div>
  );
}

/** اسکلت ساده و بدون متن ترجمه‌نشده برای بدنهٔ فهرست مقاله‌ها. */
function ArticlesBodySkeleton() {
  return (
    <div aria-hidden className="mx-auto max-w-[90rem] animate-pulse px-3 py-10 xs:px-4 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10">
        <div className="hidden h-72 rounded-2xl bg-surface-secondary lg:block" />
        <div>
          <div className="h-6 w-40 rounded-lg bg-surface-secondary" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="aspect-[4/5] rounded-xl bg-surface-secondary" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
