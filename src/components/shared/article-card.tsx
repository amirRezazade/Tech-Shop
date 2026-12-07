"use client";

import { useId } from "react";
import Image from "next/image";
import { CalendarBlank, Clock } from "@phosphor-icons/react/dist/ssr";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatArticleDate } from "@/lib/articles/date";
import { cn } from "@/lib/utils";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

/**
 * بریدهٔ گوشهٔ پایین تصویر (objectBoundingBox)؛ لبهٔ بریده سمت شروع متن است
 * (RTL: راست، LTR: چپ) تا برچسب نارنجی داخل همان فضای بریده بنشیند. */

const IMAGE_CLIP_RTL ="M 1 0 H 0 V 1 H 0.63 C 0.66 1, 0.65 0.9, 0.70 0.9 H 1 Z";
const IMAGE_CLIP_LTR ="M 0 0 H 1 V 1 H 0.37 C 0.34 1, 0.35 0.9, 0.30 0.9 H 0 Z";


export interface ArticleCardProps {
  slug: string;
  title: string;
  coverUrl: string;
  excerpt?: string | null;
  /** نام دستهٔ مرتبط مقاله؛ روی برچسب نارنجی تصویر. */
  category?: string | null;
  publishedAt?: string | null;
  readingMinutes?: number | null;
  locale: string;
  imageSizes?: string;
}

/**
 * کارت مقاله — تصویر بالا با برچسب دسته، عنوان و خلاصه دوخطی و پایین کارت
 * تاریخ انتشار و زمان مطالعه. همان کارت در صفحهٔ اصلی و صفحهٔ سر‌دسته.
 */
export function ArticleCard({ slug, title, coverUrl, excerpt, category, publishedAt, readingMinutes, locale, imageSizes = "(max-width: 480px) 62vw, (max-width: 640px) 38vw, (max-width: 768px) 34vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 17vw" }: ArticleCardProps) {
  const t = useTranslations("article.card");
  // شناسه یکتا برای clipPath؛ کارتهای متعدد در یک صفحه شناسه تکراری نمیگیرند.
  const clipId = `article-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clipPathData = locale === "fa" ? IMAGE_CLIP_RTL : IMAGE_CLIP_LTR;
  const href = `/blog/${encodeURIComponent(slug)}`;
  const date = publishedAt ? formatArticleDate(locale, publishedAt) : "";
  const badge = category?.trim() || null;
  const readingLabel = readingMinutes ? t("readingTime", { minutes: readingMinutes }) : "";

  return (
    <article className="group max-w-[280px] flex w-full h-full select-none flex-col overflow-hidden rounded-xl bg-surface shadow1 ring-1 ring-border transition-shadow duration-200 hover:shadow-lg">
      <div className="relative shrink-0">
        <Link
          href={href}
          prefetch={false}
          style={{ clipPath: `url(#${clipId})` }}
          className={cn("relative block aspect-[16/9] overflow-hidden", focusRing)}
        >
          <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
            <defs>
              <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                <path d={clipPathData} />
              </clipPath>
            </defs>
          </svg>
          <Image src={coverUrl} alt={title} fill sizes={imageSizes} draggable={false} className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        </Link>
        {/* بیرون از clip تا برچسب داخل فضای بریده کامل دیده شود */}
        {badge && (
          <span className="pointer-events-none absolute bottom-0 start-2 z-10 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
            {badge}
          </span>
        )}
      </div>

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
