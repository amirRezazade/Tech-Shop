import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Package, Warning } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";
import { StateCard, stateLinkClass } from "@/components/shared/state-card";
import { CategoryDetailHero } from "@/components/category/category-detail-hero";
import { CategoryFiltersPanel } from "@/components/category/category-filter-panel";
import { FilterUiProvider } from "@/components/shared/filter-ui";
import type { CategoryFilterData } from "@/components/category/category-filters";
import { CategoryPagination } from "@/components/category/category-pagination";
import { CategoryProductsPending } from "@/components/category/category-products-pending";
import { CategoryToolbar } from "@/components/category/category-toolbar";
import { RootCategoryHero } from "@/components/category/root-category-hero";
import { RootCategorySections } from "@/components/category/root-category-sections";
import { ProductCard } from "@/components/products/product-card";
import { CATEGORY_PAGE_SIZE, activeFilterCount, buildCategoryHref, clearCategoryFilters, getCategoryTotalPages, parseCategoryParams, type CategoryListingParams, type RawCategoryParams } from "@/lib/category-page/params";
import { getCategoryPageHero, getCategoryPageListing, getCategoryPriceRanges, getCategoryProductIds, getRootCategoryPage, mapCategoryProductCard, type CategoryProductCardData, type RootCategoryData } from "@/server/dal/category-page";

/**
 * مسیر پارامتر داینامیک دارد و هدر (لِی‌اوت) در چند Client Component از
 * usePathname استفاده می‌کند؛ پس pathname در زمان prerender معلوم نیست و
 * بدون این opt-out، ساختِ استاتیک شِل شکست می‌خورد.
 * (صفحه‌ی /product/[slug] هم به همین دلیل instant=false دارد.)
 */
export const instant = false;

const SLUG_PATTERN = /^[a-z0-9-]+$/i;
const DEFAULT_PARAMS: CategoryListingParams = parseCategoryParams({});

/** اسلاگ‌های عجیب حتی به RPC هم فرستاده نمی‌شوند. */
function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && slug.length <= 120;
}

/**
 * SEO:
 * - سر‌دسته: عنوان/توضیح از `seo_title` و `seo_description` (fallback: نام/توضیح/شعار).
 * - زیردسته: نام و شعار همان دسته.
 * هر دو مسیر کش‌شده‌اند، پس این فراخوانی دوباره به دیتابیس فشار نمی‌آورد.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidSlug(slug)) return {};

  const root = await getRootCategoryPage(slug, locale);
  if (root.data) {
    const category = root.data.category;
    const title = category.seo_title?.trim() || category.name;
    const description = category.seo_description?.trim() || category.description?.trim() || category.tagline?.trim() || undefined;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        locale: locale === "fa" ? "fa_IR" : "en_US",
      },
    };
  }

  const hero = await getCategoryPageHero(slug, locale);
  if (!hero.category) return {};

  return {
    title: hero.category.name,
    description: hero.category.tagline?.trim() || undefined,
  };
}

/**
 * صفحه‌ی دسته (Server Component) — یک مسیر برای زیردسته و سر‌دسته.
 *
 * ترتیب تصمیم‌گیری مطابق سند:
 *  1. get_root_category_page
 *  2. اگر null بود → get_category_page
 *  3. هر دو null → 404
 *
 * خطای RPC/شبکه با 404 اشتباه گرفته نمی‌شود؛ پیام عمومی و دکمهٔ تلاش دوباره
 * می‌آید. هیچ نتیجهٔ خطایی کش نمی‌شود (catch بیرون از «use cache» است).
 * تمام فیلتر/مرتب‌سازی/صفحه‌بندی در دیتابیس انجام می‌شود؛ کلاینت فقط پارامتر
 * معتبر URL را می‌فرستد و جواب را نمایش می‌دهد.
 */
export default async function CategoryPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<RawCategoryParams> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  if (!isValidSlug(slug)) notFound();

  const rootResult = await getRootCategoryPage(slug, locale);
  if (rootResult.status === "error") {
    return <CategoryErrorPage retryHref={buildCategoryHref(slug, DEFAULT_PARAMS)} />;
  }
  if (rootResult.data) {
    return <RootCategoryPageView data={rootResult.data} slug={slug} locale={locale} />;
  }

  const heroResult = await getCategoryPageHero(slug, locale);
  if (heroResult.status === "error") {
    return <CategoryErrorPage retryHref={buildCategoryHref(slug, DEFAULT_PARAMS)} />;
  }
  if (!heroResult.category) notFound();

  const dir = locale === "fa" ? "rtl" : "ltr";
  return (
    <main>
      <CategoryDetailHero category={heroResult.category} total={heroResult.total} dir={dir} />
      {/* provider بیرون از Suspense می‌ماند تا وضعیت پنل فیلتر با لود داده بعدی ریست نشود */}
      <FilterUiProvider>
        <Suspense fallback={<CategoryBodySkeleton />}>
          <CategoryListingSection slug={slug} locale={locale} searchParams={searchParams} />
        </Suspense>
      </FilterUiProvider>
    </main>
  );
}

/** سر‌دسته: هدر + بخش‌ها؛ id محصولات یک‌بار برای هر دو لیست خوانده می‌شود. */
async function RootCategoryPageView({ data, slug, locale }: { data: RootCategoryData; slug: string; locale: string }) {
  const dir = locale === "fa" ? "rtl" : "ltr";
  const allProducts = [...data.bestsellers, ...data.newest];
  const slugs = [...new Set(allProducts.map((item) => item.slug))];
  const idsResult = await getCategoryProductIds(slugs);
  const ids = idsResult.ids;
  const idsFailed = idsResult.status === "error" || slugs.some((productSlug) => !ids[productSlug]);

  if (idsFailed) {
    return (
      <main>
        <RootCategoryHero category={data.category} productCount={data.productCount} dir={dir} />
        <CategoryErrorBody retryHref={buildCategoryHref(slug, DEFAULT_PARAMS)} />
      </main>
    );
  }

  return (
    <main>
      <RootCategoryHero category={data.category} productCount={data.productCount} dir={dir} />
      <RootCategorySections subcategories={data.subcategories} bestsellers={toCards(data.bestsellers, ids)} newest={toCards(data.newest, ids)} brands={data.brands} articles={data.articles} categoryName={data.category.name} locale={locale} dir={dir} />
    </main>
  );
}

function toCards(items: RootCategoryData["bestsellers"], ids: Record<string, string>): CategoryProductCardData[] {
  return items.map((item) => mapCategoryProductCard(item, ids[item.slug]));
}

async function CategoryListingSection({ slug, locale, searchParams }: { slug: string; locale: string; searchParams: Promise<RawCategoryParams> }) {
  const t = await getTranslations("category");
  const parsed = parseCategoryParams(await searchParams);

  const [listingResult, priceRangesResult] = await Promise.all([
    getCategoryPageListing({
      slug,
      locale,
      params: parsed,
      pageSize: CATEGORY_PAGE_SIZE,
    }),
    getCategoryPriceRanges({ slug, filters: parsed.filters }),
  ]);

  if (listingResult.status === "error" || !listingResult.data) {
    return <CategoryErrorBody retryHref={buildCategoryHref(slug, parsed)} />;
  }
  if (priceRangesResult.status === "error") {
    return <CategoryErrorBody retryHref={buildCategoryHref(slug, parsed)} />;
  }

  const data = listingResult.data;
  const idsResult = await getCategoryProductIds(data.products.map((product) => product.slug));
  if (idsResult.status === "error") {
    return <CategoryErrorBody retryHref={buildCategoryHref(slug, parsed)} />;
  }

  const cards: CategoryProductCardData[] = [];
  for (const item of data.products) {
    const id = idsResult.ids[item.slug];
    // بدون id، دکمه‌های سبد/علاقه‌مندی محصول دیگری را هدف می‌گیرند.
    if (!id) return <CategoryErrorBody retryHref={buildCategoryHref(slug, parsed)} />;
    cards.push(mapCategoryProductCard(item, id));
  }

  const filterData: CategoryFilterData = {
    filters: data.filters,
    brands: data.brands,
    stock: data.stock,
    priceRange: data.priceRange,
    priceRanges: priceRangesResult.ranges,
  };

  return (
    <div className="mx-auto max-w-[90rem] px-3 py-8 xs:px-4 sm:px-6 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10">
        <CategoryFiltersPanel slug={slug} params={parsed} data={filterData} count={activeFilterCount(parsed.filters)} />

        <section aria-labelledby="category-detail-hero-title" className="flex min-w-0 flex-col">
          <CategoryToolbar slug={slug} params={parsed} data={filterData} total={data.total} />

          <CategoryProductsPending>
            {cards.length === 0 ? (
              <StateCard
                icon={<Package className="size-8" aria-hidden />}
                title={t("detail.noResultsTitle")}
                hint={t("detail.noResultsHint")}
                action={
                  <Link href={buildCategoryHref(slug, clearCategoryFilters(parsed))} scroll={false} className={stateLinkClass}>
                    {t("detail.clearFilters")}
                  </Link>
                }
              />
            ) : (
              <>
                <ul className="grid  gap-3 grid-cols-2 xs:grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] justify-center sm:gap-4 md:grid-cols-[repeat(auto-fill,minmax(min(100%,190px),1fr))] xl:grid-cols-4">
                  {cards.map(({ product, rating, reviewCount }) => (
                    <li key={product.id} className="max-w-[250px] ">
                      <ProductCard product={product} locale={locale} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw" rating={rating} reviewCount={reviewCount} />
                    </li>
                  ))}
                </ul>
                <CategoryPagination slug={slug} params={parsed} totalPages={getCategoryTotalPages(data.total, data.pageSize)} />
              </>
            )}
          </CategoryProductsPending>
        </section>
      </div>
    </div>
  );
}

async function CategoryErrorPage({ retryHref }: { retryHref: string }) {
  return (
    <main>
      <CategoryErrorBody retryHref={retryHref} />
    </main>
  );
}

async function CategoryErrorBody({ retryHref }: { retryHref: string }) {
  const t = await getTranslations("category");
  return (
    <div className="mx-auto max-w-[90rem] px-3 py-8 xs:px-4 sm:px-6 sm:py-10">
      <StateCard
        icon={<Warning className="size-8" aria-hidden />}
        title={t("errorTitle")}
        hint={t("errorHint")}
        action={
          <Link href={retryHref} className={stateLinkClass}>
            {t("retry")}
          </Link>
        }
      />
    </div>
  );
}

/** اسکلت ساده و بدون متن ترجمه‌نشده برای بدنه‌ی فهرست. */
function CategoryBodySkeleton() {
  return (
    <div aria-hidden className="mx-auto max-w-[90rem] animate-pulse px-3 py-10 xs:px-4 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10">
        <div className="hidden h-96 rounded-2xl bg-surface-secondary lg:block" />
        <div>
          <div className="h-6 w-32 rounded-lg bg-surface-secondary" />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="aspect-[4/3] rounded-2xl bg-surface-secondary" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
