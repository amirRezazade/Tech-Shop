import { Fragment, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { CalendarBlank, Clock, User } from "@phosphor-icons/react/dist/ssr";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { HomeGlyph } from "@/components/shared/home-glyph";
import { PageHero } from "@/components/shared/page-hero";
import { formatArticleDate } from "@/lib/articles/date";
import type { ArticleDetail } from "@/server/dal/articles";

/** رنگ ثابت اجزای ردیف اطلاعات زیر زیرعنوان هیرو (روی تصویر در موبایل). */
const metaIcon = "size-5 shrink-0 text-white/80 md:text-primary-text";
const metaValue = "text-xs font-semibold text-white sm:text-sm md:text-foreground";
const metaDivider = "h-4 w-px shrink-0 bg-white/20 md:bg-border";

/**
 * هدر صفحهٔ جزئیات مقاله: همان هیروی مشترک صفحات با تصویر محلی بخش مقاله‌ها،
 * مسیر ناوبری (خانه › مقاله‌ها › عنوان)، عنوان و خلاصه؛ زیر آن سه بخش کنار هم
 * فقط با آیکون و مقدار (برچسب‌ها برای صفحه‌خوان sr-only هستند) و جداکنندهٔ ملایم.
 */
export async function ArticleDetailHero({ article, readingMinutes, dir }: { article: ArticleDetail; readingMinutes: number; dir: "rtl" | "ltr" }) {
  const t = await getTranslations("article");
  const nav = await getTranslations("nav");
  const publishedAt = formatArticleDate(dir === "rtl" ? "fa" : "en", article.publishedAt);

  const metaItems: { key: string; label: string; icon: ReactNode; value: string }[] = [];
  if (article.authorName) {
    metaItems.push({
      key: "author",
      label: t("authorLabel"),
      icon: <User className={metaIcon} weight="light" aria-hidden />,
      value: article.authorName,
    });
  }
  if (publishedAt) {
    metaItems.push({
      key: "published",
      label: t("publishedLabel"),
      icon: <CalendarBlank className={metaIcon} weight="light" aria-hidden />,
      value: publishedAt,
    });
  }
  metaItems.push({
    key: "reading",
    label: t("readingTimeLabel"),
    icon: <Clock className={metaIcon} weight="light" aria-hidden />,
    value: t("readingTimeValue", { minutes: readingMinutes }),
  });

  return (
    <PageHero
      dir={dir}
      titleId="article-hero-title"
      imageSrc="/heroImages/article-hero.png"
      title={article.title}
      subtitle={article.excerpt || undefined}
      breadcrumb={
        <Breadcrumb
          label={t("breadcrumb")}
          tone="onImage"
          size="xs"
          items={[{ label: t("home"), href: "/", icon: <HomeGlyph />, iconOnly: true }, { label: nav("articles"), href: "/blog" }, { label: article.title }]}
        />
      }
      meta={
        <dl className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          {metaItems.map((item, index) => (
            <Fragment key={item.key}>
              {index > 0 && <span aria-hidden className={metaDivider} />}
              <div className="flex min-w-0 items-center gap-2">
                {item.icon}
                <dt className="sr-only">{item.label}</dt>
                <dd className={metaValue}>{item.value}</dd>
              </div>
            </Fragment>
          ))}
        </dl>
      }
    />
  );
}
