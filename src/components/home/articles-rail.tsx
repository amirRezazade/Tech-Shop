"use client";

import { useTranslations } from "next-intl";
import { ArticleCard } from "@/components/shared/article-card";
import { Carousel } from "@/components/shared/carousel";
import {
  CAROUSEL_IMAGE_SIZES,
  CAROUSEL_SLIDE_CLASS,
} from "@/components/shared/carousel-tokens";
import type { HomeArticle } from "@/server/dal/articles";
import { SectionHeader } from "./section-header";

/** اسلایدر مقالات: همان اسلایدر مشترک و همان کارت مقالهای که همیشه استفاده میشود. */
export function ArticlesRail({ articles, dir, locale }: { articles: HomeArticle[]; dir: "rtl" | "ltr"; locale: string }) {
  const t = useTranslations("home.articles");
  if (articles.length === 0) return null;

  return (
    <div dir={dir} className="min-w-0">
      <SectionHeader
        title={t("title")}
        subtitle={t("subtitle")}
        viewAll={{ href: "/blog", label: t("viewAll") }}
        align="start"
      />
      <Carousel
        dir={dir}
        label={t("carouselLabel")}
        hint={t("keyboardHint")}
        previousLabel={t("previous")}
        nextLabel={t("next")}
        slideClassName={CAROUSEL_SLIDE_CLASS.article}
        slides={articles.map((article, index) => ({
          key: article.id,
          label: t("slideLabel", { index: index + 1, total: articles.length }),
          content: (
            <ArticleCard
              slug={article.slug}
              title={article.title}
              excerpt={article.excerpt}
              category={article.categoryName}
              coverUrl={article.coverImageUrl}
              publishedAt={article.publishedAt}
              readingMinutes={article.readingMinutes}
              locale={locale}
              imageSizes={CAROUSEL_IMAGE_SIZES.article}
            />
          ),
        }))}
      />
    </div>
  );
}
