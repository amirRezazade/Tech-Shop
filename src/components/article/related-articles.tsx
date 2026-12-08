import { getTranslations } from "next-intl/server";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";
import { ArticleCard } from "@/components/shared/article-card";
import { Carousel } from "@/components/shared/carousel";
import { CAROUSEL_SLIDE_CLASS } from "@/components/shared/carousel-tokens";
import { cn } from "@/lib/utils";
import type { RelatedArticle } from "@/server/dal/articles";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

/**
 * بخش «مقالات مرتبط» انتهای صفحهٔ مقاله؛ فقط همان مقالاتی که get_article_detail
 * برمی‌گرداند، در اسلایدر لمسی بدون دکمه. کنار تیتر، لینک فهرست مقاله‌های همان
 * دسته قرار دارد.
 */
export async function RelatedArticles({
  articles,
  categorySlug,
  locale,
  dir,
}: {
  articles: RelatedArticle[];
  /** اسلاگ دستهٔ مقاله برای لینک فیلتر فهرست؛ بدون دسته → فهرست کل. */
  categorySlug: string | null;
  locale: string;
  dir: "rtl" | "ltr";
}) {
  // با یک یا دو مقالهٔ مرتبط، بخش انتهای صفحه ارزش نمایش ندارد؛ فقط از سه به بالا.
  if (articles.length <= 2) return null;

  const t = await getTranslations("article");
  const viewAllHref = categorySlug ? `/blog?categories=${encodeURIComponent(categorySlug)}` : "/blog";

  return (
    <section
      aria-labelledby="related-articles-title"
      className="mx-auto w-full max-w-[90rem] px-3 pb-10 xs:px-4 sm:px-6 sm:pb-14"
    >
      <div className="mb-3 flex items-end justify-between gap-3 sm:mb-4">
        <h2
          id="related-articles-title"
          className="relative ms-2.5 text-lg font-bold tracking-tight text-foreground before:absolute before:top-1/2 before:-start-2.5 xs:before:-start-3 before:block before:h-[15px] before:w-1 before:-translate-y-1/2 before:rounded-sm before:bg-primary sm:text-xl"
        >
          {t("relatedTitle")}
        </h2>
        <Link
          href={viewAllHref}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-md text-xs font-semibold text-foreground transition-colors hover:text-primary-text sm:text-sm",
            focusRing,
          )}
        >
          {t("viewAll")}
          <ArrowRight className="size-4 shrink-0 text-primary rtl:rotate-180" weight="bold" aria-hidden />
        </Link>
      </div>
      <Carousel
        dir={dir}
        label={t("relatedTitle")}
        slideClassName={CAROUSEL_SLIDE_CLASS.article}
        slides={articles.map((article) => ({
          key: article.slug,
          label: article.title,
          content: (
            <ArticleCard
              slug={article.slug}
              title={article.title}
              excerpt={article.excerpt}
              category={article.categoryName}
              coverUrl={article.coverImageUrl}
              publishedAt={article.publishedAt}
              locale={locale}
            />
          ),
        }))}
      />
    </section>
  );
}
