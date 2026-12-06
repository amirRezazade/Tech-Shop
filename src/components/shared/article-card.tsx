"use client";

import Image from "next/image";
import { CalendarBlank, Clock } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatArticleDate } from "@/lib/articles/date";
import { cn } from "@/lib/utils";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

/** برچسب روی تصویر؛ فقط kindهای شناخته‌شده ترجمه دارند. */
const KIND_LABEL_KEYS: Record<string, "kind.article" | "kind.buying_guide"> = {
  article: "kind.article",
  buying_guide: "kind.buying_guide",
};

export interface ArticleCardProps {
  slug: string;
  title: string;
  coverUrl: string;
  excerpt?: string | null;
  kind?: string | null;
  publishedAt?: string | null;
  readingMinutes?: number | null;
  locale: string;
  imageSizes?: string;
}

/**
 * کارت مقاله — تصویر بالا با برچسب نوع، عنوان و خلاصه دوخطی و پایین کارت
 * تاریخ انتشار و زمان مطالعه. همان کارت در صفحهٔ اصلی و صفحهٔ سر‌دسته.
 */
export function ArticleCard({ slug, title, coverUrl, excerpt, kind, publishedAt, readingMinutes, locale, imageSizes = "(max-width: 480px) 62vw, (max-width: 640px) 38vw, (max-width: 768px) 34vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 17vw" }: ArticleCardProps) {
  const t = useTranslations("article.card");
  const href = `/articles/${encodeURIComponent(slug)}`;
  const date = publishedAt ? formatArticleDate(locale, publishedAt) : "";
  const badgeKey = kind ? KIND_LABEL_KEYS[kind] : undefined;
  const badge = badgeKey ? t(badgeKey) : null;
  const readingLabel = readingMinutes ? t("readingTime", { minutes: readingMinutes }) : "";

  return (
    <article className="group max-w-[280px] flex w-full h-full select-none flex-col overflow-hidden rounded-xl bg-surface shadow1 ring-1 ring-border transition-shadow duration-200 hover:shadow-lg">
      <Link href={href} prefetch={false} className={cn("relative block aspect-[16/9] shrink-0 overflow-hidden", focusRing)}>
        <Image src={coverUrl} alt={title} fill sizes={imageSizes} draggable={false} className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        {badge && <span className="absolute bottom-2.5 start-2.5 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">{badge}</span>}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-2 sm:p-3">
        <h3 className="line-clamp-2 min-h-10 text-xs xs:text-sm font-extrabold leading-5 text-foreground">
          <Link href={href} prefetch={false} className={cn("transition-colors hover:text-primary-text", focusRing)}>
            {title}
          </Link>
        </h3>

        {excerpt && <p className="hidden xs:inline-block line-clamp-2 min-h-10 text-xs leading-5 text-text-secondary">{excerpt}</p>}

        <div className="mt-auto flex flex-wrap sm:flex-nowra items-center justify-between  pt-1.5 text-[11px] text-text-muted">
          {date ? (
            <span className="inline-flex items-center gap-1">
              <CalendarBlank className="size-3.5 shrink-0" weight="regular" aria-hidden />
              {date}
            </span>
          ) : (
            <span />
          )}
          {readingLabel && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5 shrink-0" weight="regular" aria-hidden />
              {readingLabel}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
