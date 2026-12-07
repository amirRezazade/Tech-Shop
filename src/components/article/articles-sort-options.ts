import { ARTICLE_SORTS, type ArticleSort } from "@/lib/articles-page/params";
import type { SortOption } from "@/components/shared/sort-menu";

/** کلید ترجمهٔ هر ترتیب در namespace «article.list» */
const SORT_LABEL_KEYS: Record<ArticleSort, string> = {
  newest: "sortNewest",
  oldest: "sortOldest",
  popular: "sortPopular",
};

/** گزینه‌های ترتیب مقاله‌ها؛ دادهٔ سریالایزبل برای SortMenu. */
export const ARTICLE_SORT_OPTIONS: SortOption[] = ARTICLE_SORTS.map((sort) => ({
  value: sort,
  labelKey: SORT_LABEL_KEYS[sort],
}));
