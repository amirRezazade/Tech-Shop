import { CATEGORY_SORTS, type CategorySort } from "@/lib/category-page/params";
import type { SortOption } from "@/components/shared/sort-menu";

/** کلید ترجمهٔ هر ترتیب در namespace «category.detail» */
const SORT_LABEL_KEYS: Record<CategorySort, string> = {
  newest: "sortNewest",
  price_asc: "sortPriceAsc",
  price_desc: "sortPriceDesc",
  bestsellers: "sortBestsellers",
  rating: "sortRating",
};

/** گزینه‌های ترتیب محصولات؛ دادهٔ سریالایزبل برای SortMenu. */
export const CATEGORY_SORT_OPTIONS: SortOption[] = CATEGORY_SORTS.map((sort) => ({
  value: sort,
  labelKey: SORT_LABEL_KEYS[sort],
}));
