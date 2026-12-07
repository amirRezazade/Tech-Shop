import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowRight, CalendarBlank } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";
import { formatArticleDate } from "@/lib/articles/date";
import type { HomeArticle } from "@/server/dal/articles";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

/** کارت «مقالات محبوب» کنار مقاله؛ سه مقاله با تصویر کوچک، عنوان و تاریخ. */
export async function PopularArticles({ articles, locale }: { articles: HomeArticle[]; locale: string }) {
  if (articles.length === 0) return null;

  const t = await getTranslations("article");

  return (
    <section aria-label={t("popularTitle")} className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-foreground">{t("popularTitle")}</h2>
        <Link
          href="/blog"
          className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-primary-hover", focusRing)}
        >
          {t("viewAll")}
          <ArrowRight className="size-3.5 shrink-0 rtl:rotate-180" weight="bold" aria-hidden />
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {articles.map((article) => {
          const date = formatArticleDate(locale, article.publishedAt);
          return (
            <li key={article.id} className="py-3 first:pt-0 last:pb-0">
              <Link
                href={`/blog/${encodeURIComponent(article.slug)}`}
                prefetch={false}
                className={cn("group flex items-start gap-1.5 lg:gap-3", focusRing)}
              >
                <span className="relative h-17 w-23 md:w-20 lg:w-25 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-secondary">
                  <Image
                    src={article.coverImageUrl}
                    alt={article.title}
                    fill
                    sizes="90px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-xs font-bold leading-5 text-foreground transition-colors group-hover:text-primary-text">
                    {article.title}
                  </span>
                  {date && (
                    <span className="mt-1.5 flex items-center gap-1 text-[11px] text-text-muted">
                      <CalendarBlank className="size-3.5 shrink-0" aria-hidden />
                      {date}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
