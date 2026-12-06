import { getTranslations } from "next-intl/server";
import { Newspaper } from "@phosphor-icons/react/dist/ssr";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { HomeGlyph } from "@/components/shared/home-glyph";
import { PageHero } from "@/components/shared/page-hero";

/**
 * هدر فهرست مقاله‌ها — همان هیروی صفحات دسته‌بندی؛ زیر زیرعنوان تعداد کل
 * مقاله‌های منتشرشده با یک آیکون کوچک نمایش داده می‌شود.
 */
export async function ArticlesHero({ total, dir }: { total: number; dir: "rtl" | "ltr" }) {
  const t = await getTranslations("article");
  const nav = await getTranslations("nav");
  const home = await getTranslations("home.articles");

  return (
    <PageHero
      dir={dir}
      titleId="articles-hero-title"
      imageSrc="/heroImages/articles-hero.png"
      title={nav("articles")}
      subtitle={home("subtitle")}
      breadcrumb={
        <Breadcrumb
          label={t("breadcrumb")}
          tone="onImage"
          size="xs"
          items={[
            { label: t("home"), href: "/", icon: <HomeGlyph />, iconOnly: true },
            { label: nav("articles") },
          ]}
        />
      }
      meta={
        total > 0 ? (
          <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full text-xs font-semibold text-white sm:text-sm md:text-foreground">
            <Newspaper className="size-5 shrink-0" weight="light" aria-hidden />
            {t("articleCount", { count: total })}
          </span>
        ) : undefined
      }
    />
  );
}
