import { getLocale, getTranslations } from "next-intl/server";
import { FilterTrigger } from "@/components/shared/filter-ui";
import { SortMenu } from "@/components/shared/sort-menu";
import { CATEGORY_SORT_OPTIONS } from "./category-sort-options";
import { CATEGORY_SORTS, activeFilterCount, buildCategoryHref, clearCategoryFilters, withBrand, withPrice, withSpec, withStock, withSort, type CategoryListingParams, type CategorySort } from "@/lib/category-page/params";
import { formatNumber, formatPrice } from "@/lib/money";
import { CategoryActiveFilters, type ActiveFilterChip } from "./category-active-filters";
import type { CategoryFilterData } from "./category-filters";

/**
 * ردیف بالای محصولات: تعداد نتیجه، دکمهٔ فیلتر موبایل، ترتیب نمایش و چیپهای
 * فیلترهای active. هر چیپ لینکی است که همان فیلتر را حذف میکند و بقیه را نگه
 * میدارد؛ پس وضعیت همیشه در URL است و قابل اشتراک میماند.
 */
export async function CategoryToolbar({ slug, params, data, total }: { slug: string; params: CategoryListingParams; data: CategoryFilterData; total: number }) {
  const t = await getTranslations("category.detail");
  const locale = await getLocale();
  const { filters } = params;
  const chips: ActiveFilterChip[] = [];
  const sortHrefs = Object.fromEntries(CATEGORY_SORTS.map((sort) => [sort, buildCategoryHref(slug, withSort(params, sort))])) as Record<CategorySort, string>;

  for (const brandSlug of filters.brands) {
    const brand = data.brands.find((item) => item.slug === brandSlug);
    chips.push({
      key: `brand-${brandSlug}`,
      label: brand?.name ?? brandSlug,
      href: buildCategoryHref(slug, withBrand(params, brandSlug)),
    });
  }

  for (const [code, values] of Object.entries(filters.specs)) {
    const facet = data.filters.find((item) => item.code === code);
    for (const value of values) {
      const numeric = Number(value);
      const optionLabel = facet?.type === "number" && facet.unit ? `${Number.isFinite(numeric) ? formatNumber(numeric, locale) : value} ${facet.unit}` : value;
      chips.push({
        key: `spec-${code}-${value}`,
        label: t("specFilter", { name: facet?.name ?? code, value: optionLabel }),
        href: buildCategoryHref(slug, withSpec(params, code, value)),
      });
    }
  }

  if (filters.inStock) {
    chips.push({
      key: "stock",
      label: t("inStockOnly"),
      href: buildCategoryHref(slug, withStock(params, false)),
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
      href: buildCategoryHref(slug, withPrice(params, null, null)),
    });
  }

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-text-secondary">
          {t("resultCount", { count: total })}
        </p>
        <div className="grow xs:grow-0 flex flex-wrap items-center justify-between gap-2">
          <FilterTrigger count={activeFilterCount(filters)} label={t("filters")} panelId="category-filters-panel" />
          <SortMenu value={params.sort} options={CATEGORY_SORT_OPTIONS} hrefs={sortHrefs} namespace="category.detail" />
        </div>
      </div>

      <CategoryActiveFilters chips={chips} clearHref={buildCategoryHref(slug, clearCategoryFilters(params))} />
    </div>
  );
}
