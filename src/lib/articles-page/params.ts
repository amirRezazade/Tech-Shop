import { z } from "zod";

/**
 * وضعیت فهرست مقاله‌ها فقط در URL زندگی می‌کند: جستجو، دسته‌ها، مرتب‌سازی و
 * صفحه. سرور همین پارامترها را اعتبارسنجی می‌کند و فیلتر/صفحه‌بندی را روی
 * دادهٔ سروری انجام می‌دهد.
 */

export const ARTICLES_PAGE_SIZE = 8;
export const ARTICLES_MAX_PAGE = 500;
export const ARTICLE_SORTS = ["newest", "oldest", "title"] as const;
export type ArticleSort = (typeof ARTICLE_SORTS)[number];

export interface ArticleFilters {
  q: string;
  categories: string[];
}

export interface ArticlesListingParams {
  filters: ArticleFilters;
  sort: ArticleSort;
  page: number;
}

export type RawArticlesParams = Record<string, string | string[] | undefined>;

const MAX_VALUES_PER_FILTER = 48;
const MAX_QUERY_LENGTH = 80;

const slugSchema = z
  .string()
  .trim()
  .max(80)
  .regex(/^[a-z0-9-]+$/i);

const firstValue = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

function csvValues(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : value;
  if (!raw) return [];
  return [...new Set(raw.split(",").map((part) => part.trim()).filter(Boolean))].slice(0, MAX_VALUES_PER_FILTER);
}

function validSlugs(values: string[]): string[] {
  return values.filter((value) => slugSchema.safeParse(value).success);
}

function pageOrDefault(value: string | string[] | undefined): number {
  const raw = firstValue(value);
  if (raw == null || raw.trim() === "") return 1;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, ARTICLES_MAX_PAGE);
}

function normalizeQuery(value: string | string[] | undefined): string {
  return (firstValue(value) ?? "").trim().slice(0, MAX_QUERY_LENGTH);
}

export function parseArticlesParams(input: RawArticlesParams): ArticlesListingParams {
  const rawSort = firstValue(input.sort);

  return {
    filters: {
      q: normalizeQuery(input.q),
      categories: validSlugs(csvValues(input.categories)),
    },
    sort: ARTICLE_SORTS.find((key) => key === rawSort) ?? "newest",
    page: pageOrDefault(input.page),
  };
}

/** لینک فهرست با تمام پارامترهای وضعیت فعلی. */
export function buildArticlesHref(params: ArticlesListingParams): string {
  const query = new URLSearchParams();
  const { filters } = params;

  if (filters.q) query.set("q", filters.q);
  if (filters.categories.length > 0) query.set("categories", filters.categories.join(","));
  if (params.sort !== "newest") query.set("sort", params.sort);
  if (params.page > 1) query.set("page", String(params.page));

  const search = query.toString();
  return search ? `/articles?${search}` : "/articles";
}

/** هر تغییر فیلتر یا مرتب‌سازی صفحه را به ۱ برمی‌گرداند. */
function resetPage(params: ArticlesListingParams): ArticlesListingParams {
  return { ...params, page: 1 };
}

export function withSearch(params: ArticlesListingParams, q: string): ArticlesListingParams {
  return resetPage({ ...params, filters: { ...params.filters, q: q.trim().slice(0, MAX_QUERY_LENGTH) } });
}

export function withCategory(params: ArticlesListingParams, slug: string): ArticlesListingParams {
  const categories = params.filters.categories.includes(slug)
    ? params.filters.categories.filter((item) => item !== slug)
    : [...params.filters.categories, slug];
  return resetPage({ ...params, filters: { ...params.filters, categories } });
}

export function withSort(params: ArticlesListingParams, sort: ArticleSort): ArticlesListingParams {
  return resetPage({ ...params, sort });
}

export function withPage(params: ArticlesListingParams, page: number): ArticlesListingParams {
  return { ...params, page: Number.isInteger(page) && page >= 1 ? Math.min(page, ARTICLES_MAX_PAGE) : 1 };
}

export function clearArticleFilters(params: ArticlesListingParams): ArticlesListingParams {
  return resetPage({ ...params, filters: { q: "", categories: [] } });
}

export function activeArticleFilterCount(filters: ArticleFilters): number {
  return filters.categories.length + (filters.q ? 1 : 0);
}

export function getArticlesTotalPages(total: number, pageSize = ARTICLES_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(Math.max(0, total) / pageSize));
}
