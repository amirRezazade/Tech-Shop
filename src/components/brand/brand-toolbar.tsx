import { getLocale, getTranslations } from "next-intl/server";
import { FilterTrigger } from "@/components/shared/filter-ui";
import { SortMenu } from "@/components/shared/sort-menu";
import { CategoryActiveFilters, type ActiveFilterChip } from "@/components/category/category-active-filters";
import { CATEGORY_SORT_OPTIONS } from "@/components/category/category-sort-options";
import { CATEGORY_SORTS, type CategorySort } from "@/lib/category-page/params";
import { activeBrandFilterCount, buildBrandHref, clearBrandFilters, withCategory, withPrice, withSort, withStock, type BrandListingParams } from "@/lib/brand-page/params";
import { formatPrice } from "@/lib/money";
import type { BrandFilterData } from "./brand-filters";

/**
 * ردیف بالای محصولات برند: تعداد نتیجه، دکمهٔ فیلتر موبایل، ترتیب نمایش و
 * چیپ‌های فیلترهای فعال. هر چیپ لینکی است که همان فیلتر را حذف می‌کند و بقیه
 * را نگه می‌دارد؛ پس وضعیت همیشه در URL می‌ماند و قابل اشتراک است.
 */
export async function BrandToolbar({ slug, params, data, total }: { slug: string; params: BrandListingParams; data: BrandFilterData; total: number }) {
  const t = await getTranslations("category.detail");
  const locale = await getLocale();
  const { filters } = params;
  const chips: ActiveFilterChip[] = [];
  const sortHrefs = Object.fromEntries(CATEGORY_SORTS.map((sort) => [sort, buildBrandHref(slug, withSort(params, sort))])) as Record<CategorySort, string>;

  for (const categorySlug of filters.categories) {
    const category = data.categories.find((item) => item.slug === categorySlug);
    chips.push({
      key: `category-${categorySlug}`,
      label: category?.name ?? categorySlug,
      href: buildBrandHref(slug, withCategory(params, categorySlug)),
    });
  }

  if (filters.inStock) {
    chips.push({
      key: "stock",
      label: t("inStockOnly"),
      href: buildBrandHref(slug, withStock(params, false)),
    });
  }

  if (filters.minPrice != null || filters.maxPrice != null) {
    const min = filters.minPrice ?? data.priceRange.minCents;
    const max = filters.maxPrice ?? data.priceRange.maxCents;
    // با نتیجهٔ خالی، کران‌های RPC null هستند؛ چیپ باید همان انتخاب کاربر را نشان دهد.
    const label = min != null && max != null ? t("priceFilter", { min: formatPrice(min / 100, locale), max: formatPrice(max / 100, locale) }) : min != null ? t("priceFrom", { min: formatPrice(min / 100, locale) }) : t("priceTo", { max: formatPrice((max ?? 0) / 100, locale) });
    chips.push({
      key: "price",
      label,
      href: buildBrandHref(slug, withPrice(params, null, null)),
    });
  }

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-text-secondary">
          {t("resultCount", { count: total })}
        </p>
        <div className="grow xs:grow-0 flex flex-wrap items-center justify-between gap-2">
          <FilterTrigger count={activeBrandFilterCount(filters)} label={t("filters")} panelId="brand-filters-panel" />
          <SortMenu value={params.sort} options={CATEGORY_SORT_OPTIONS} hrefs={sortHrefs} namespace="category.detail" />
        </div>
      </div>

      <CategoryActiveFilters chips={chips} clearHref={buildBrandHref(slug, clearBrandFilters(params))} />
    </div>
  );
}
