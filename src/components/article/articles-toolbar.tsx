import { getTranslations } from "next-intl/server";
import { SortMenu } from "@/components/shared/sort-menu";
import { ARTICLE_SORT_OPTIONS } from "./articles-sort-options";
import { ARTICLE_SORTS, buildArticlesHref, withSort, type ArticleSort, type ArticlesListingParams } from "@/lib/articles-page/params";

/**
 * ردیف بالای فهرست مقاله‌ها: «نمایش از تا X از Y مقاله» (بازهٔ همین صفحه از کل
 * نتایج فیلترشده) و دراپ‌داون مرتب‌سازی در مقابلش. تغییر ترتیب فقط URL را
 * عوض می‌کند (صفحه به ۱ برمی‌گردد).
 */
export async function ArticlesToolbar({ params, from, to, total }: { params: ArticlesListingParams; from: number; to: number; total: number }) {
  const t = await getTranslations("article.list");
  const sortHrefs = Object.fromEntries(ARTICLE_SORTS.map((sort) => [sort, buildArticlesHref(withSort(params, sort))])) as Record<ArticleSort, string>;
  const hasRange = total > 0 && to >= from;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p role="status" className="text-sm text-text-secondary">
        {hasRange ? t("resultRange", { from, to, total }) : t("resultZero")}
      </p>
      <SortMenu value={params.sort} options={ARTICLE_SORT_OPTIONS} hrefs={sortHrefs} namespace="article.list" />
    </div>
  );
}
