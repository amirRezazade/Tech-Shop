import { getTranslations } from "next-intl/server";
import { buildArticleCoverUrl } from "@/lib/articles/paths";
import { getArticleReadingMinutes } from "@/server/dal/articles";
import { buildBrandLogoUrl } from "@/lib/brands/paths";
import { env } from "@/lib/env";
import { buildCategoryPageImageUrl, type CategoryProductCardData, type RootArticle, type RootBrand, type RootSubcategory } from "@/server/dal/category-page";
import { ProductCard } from "@/components/products/product-card";
import { ArticleCard } from "@/components/shared/article-card";
import { BrandTile } from "@/components/shared/brand-tile";
import { Carousel } from "@/components/shared/carousel";
import { CAROUSEL_IMAGE_SIZES, CAROUSEL_SLIDE_CLASS } from "@/components/shared/carousel-tokens";
import { CategoryCard } from "./category-card";
import { CategorySectionHeader } from "./category-section-header";

/**
 * بخش‌های صفحهٔ سر‌دسته: زیردسته‌ها، پرفروش‌ها، جدیدترین‌ها، برندها و مقالات.
 *
 * اسلایدرها، کارت محصول، تایل برند و کارت مقاله دقیقاً همان اجزای صفحهٔ اصلی
 * هستند؛ فقط داده و ترجمهٔ عنوان‌ها از این صفحه می‌آید. هر بخش بدون داده رندر
 * نمی‌شود تا عنوان یا فضای خالی روی صفحه نماند.
 */
export async function RootCategorySections({ subcategories, bestsellers, newest, brands, articles, categoryName, locale, dir }: { subcategories: RootSubcategory[]; bestsellers: CategoryProductCardData[]; newest: CategoryProductCardData[]; brands: RootBrand[]; articles: RootArticle[]; categoryName: string; locale: string; dir: "rtl" | "ltr" }) {
  const t = await getTranslations("category.root");
  const countT = await getTranslations("category.detail");

  const brandCards = brands.flatMap((brand) => {
    const logoUrl = buildBrandLogoUrl(env.NEXT_PUBLIC_SUPABASE_URL, brand.logo_path);
    // برند بدون لوگو تایل متنی نمی‌سازد؛ طبق طرح فقط لوگو نمایش داده می‌شود.
    if (!logoUrl) return [];
    return [{ ...brand, logoUrl }];
  });

  const articleCards = articles.flatMap((article) => {
    const coverUrl = buildArticleCoverUrl(env.NEXT_PUBLIC_SUPABASE_URL, article.cover_image_path);
    if (!coverUrl) return [];
    return [{ ...article, coverUrl }];
  });

  // RPC بدنهٔ مقاله را نمی‌فرستد؛ زمان مطالعه با یک کوئری جدا برای همین اسلاگ‌ها می‌آید.
  const readingMinutes = await getArticleReadingMinutes(articleCards.map((article) => article.slug), locale);

  return (
    <div dir={dir} className="mx-auto flex max-w-[90rem] flex-col gap-10 px-3 py-8 xs:px-4 sm:gap-12 sm:px-6 sm:py-10">
      {subcategories.length > 0 && (
        <section aria-labelledby="root-subcategories-title">
          <CategorySectionHeader id="root-subcategories-title" title={t("subcategoriesTitle")} subtitle={t("subcategoriesSubtitle")} />
       <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,170px),1fr))] gap-3 justify-items-center sm:grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))] lg:grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] lg:gap-4">
  {subcategories.map((subcategory) => (
    <li key={subcategory.slug} className="w-full max-w-[220px] xs:max-w-[230px]">
      <CategoryCard
        name={subcategory.name}
        href={`/category/${encodeURIComponent(subcategory.slug)}`}
        imageUrl={buildCategoryPageImageUrl(
          "categories",
          subcategory.image_path
        )}
        tagline={subcategory.tagline}
        productCountLabel={countT("productCount", {
          count: subcategory.product_count,
        })}/>
    </li>
  ))}
</ul>
        </section>
      )}

      {bestsellers.length > 0 && (
        <section aria-labelledby="root-bestsellers-title">
          <CategorySectionHeader id="root-bestsellers-title" title={t("bestsellersTitle")} subtitle={t("bestsellersSubtitle")} />
          <Carousel
            dir={dir}
            label={t("carousel.productLabel")}
            hint={t("carousel.productHint")}
            previousLabel={t("carousel.previous")}
            nextLabel={t("carousel.next")}
            slideClassName={CAROUSEL_SLIDE_CLASS.product}
            slides={bestsellers.map(({ product, rating, reviewCount }, index) => ({
              key: product.id,
              label: t("carousel.productSlide", {
                index: index + 1,
                total: bestsellers.length,
              }),
              content: <ProductCard product={product} locale={locale} sizes={CAROUSEL_IMAGE_SIZES.product} rating={rating} reviewCount={reviewCount} />,
            }))}
          />
        </section>
      )}

      {newest.length > 0 && (
        <section aria-labelledby="root-newest-title">
          <CategorySectionHeader id="root-newest-title" title={t("newestTitle")} subtitle={t("newestSubtitle")} />
          <Carousel
            dir={dir}
            label={t("carousel.productLabel")}
            hint={t("carousel.productHint")}
            previousLabel={t("carousel.previous")}
            nextLabel={t("carousel.next")}
            slideClassName={CAROUSEL_SLIDE_CLASS.product}
            slides={newest.map(({ product, rating, reviewCount }, index) => ({
              key: product.id,
              label: t("carousel.productSlide", {
                index: index + 1,
                total: newest.length,
              }),
              content: <ProductCard product={product} locale={locale} sizes={CAROUSEL_IMAGE_SIZES.product} rating={rating} reviewCount={reviewCount} forceNewBadge />,
            }))}
          />
        </section>
      )}

      {brandCards.length > 0 && (
        <section aria-labelledby="root-brands-title">
          <CategorySectionHeader id="root-brands-title" title={t("brandsTitle")} subtitle={t("brandsSubtitle")} />
          <Carousel
            dir={dir}
            label={t("carousel.brandLabel")}
            hint={t("carousel.brandHint")}
            loop
            slideClassName={CAROUSEL_SLIDE_CLASS.brand}
            slides={brandCards.map((brand, index) => ({
              key: brand.slug,
              label: t("carousel.brandSlide", {
                index: index + 1,
                total: brandCards.length,
              }),
              content: <BrandTile slug={brand.slug} name={brand.name} logoUrl={brand.logoUrl} />,
            }))}
          />
        </section>
      )}

      {articleCards.length > 0 && (
        <section aria-labelledby="root-articles-title">
          <CategorySectionHeader id="root-articles-title" title={t("articlesTitle")} subtitle={t("articlesSubtitle")} />
          <Carousel
            dir={dir}
            label={t("carousel.articleLabel")}
            hint={t("carousel.articleHint")}
            previousLabel={t("carousel.previous")}
            nextLabel={t("carousel.next")}
            slideClassName={CAROUSEL_SLIDE_CLASS.article}
            slides={articleCards.map((article, index) => ({
              key: article.slug,
              label: t("carousel.articleSlide", {
                index: index + 1,
                total: articleCards.length,
              }),
              content: <ArticleCard slug={article.slug} title={article.title} excerpt={article.excerpt} category={categoryName} coverUrl={article.coverUrl} publishedAt={article.published_at} readingMinutes={readingMinutes[article.slug]} locale={locale} imageSizes={CAROUSEL_IMAGE_SIZES.article} />,
            }))}
          />
        </section>
      )}
    </div>
  );
}
