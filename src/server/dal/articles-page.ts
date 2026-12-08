import { z } from "zod";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/lib/env";
import { buildArticleCoverUrl } from "@/lib/articles/paths";
import { estimateReadingMinutes } from "@/server/dal/articles";
import { ARTICLES_PAGE_SIZE, type ArticleFilters, type ArticleSort } from "@/lib/articles-page/params";

/**
 * DAL فهرست مقاله‌ها.
 *
 * RPC فهرست مقاله وجود ندارد؛ پس ردیف‌های منتشرشده (همراه ترجمه‌ها و
 * دسته‌بندی‌ها) یک‌بار از PostgREST خوانده و کش می‌شوند و فیلتر/جستجو/ترتیب/
 * صفحه‌بندی روی همان مجموعه در سرور انجام می‌شود. حجم داده کوچک است و همهٔ
 * پارامترهای ورودی از lib/articles-page/params اعتبارسنجی شده‌اند؛ هیچ ورودی
 * خامی به کوئری نمی‌رسد. خطای دیتابیس بیرون از کش به status=error تبدیل می‌شود.
 */

const MAX_ARTICLES = 500;
const FALLBACK_LOCALES = ["en", "fa"] as const;

const translationSchema = z.object({
  locale: z.string().min(1),
  title: z.string().nullish(),
  excerpt: z.string().nullish(),
  body: z.string().nullish(),
});

const articleRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  cover_image_path: z.string().nullish(),
  published_at: z.string().nullish(),
  popularity: z.number().nullish(),
  article_translations: z.array(translationSchema).nullish(),
  article_categories: z.array(z.object({ category_id: z.string().min(1) })).nullish(),
});

const categoryRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  category_translations: z
    .array(z.object({ locale: z.string().min(1), name: z.string().nullish() }))
    .nullish(),
});

type ArticleRow = z.infer<typeof articleRowSchema>;
type CategoryRow = z.infer<typeof categoryRowSchema>;

const ARTICLE_INDEX_COLUMNS =
  "id,slug,cover_image_path,published_at,popularity,article_translations(locale,title,excerpt,body),article_categories(category_id)";
const CATEGORY_COLUMNS = "id,slug,category_translations(locale,name)";

/** شناسه‌های UUID دیتابیس؛ ورودی غیرمنتظره به کوئری نمی‌رسد. */
const categoryIdSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

export interface ArticleListItem {
  slug: string;
  title: string;
  excerpt: string;
  /** نام دستهٔ مرتبط مقاله برای برچسب کارت؛ نبود دسته → رشتهٔ خالی. */
  categoryName: string;
  coverUrl: string;
  publishedAt: string;
  readingMinutes: number;
}

export interface ArticleCategoryFacet {
  slug: string;
  name: string;
  /** تعداد مقاله‌های منتشرشده در این دسته */
  count: number;
}

export interface ArticlesPageData {
  articles: ArticleListItem[];
  /** تعداد نتیجه پس از اعمال فیلترها */
  total: number;
  categories: ArticleCategoryFacet[];
}

export interface ArticlesPageResult {
  data: ArticlesPageData | null;
  status: "ok" | "error";
}

interface IndexedArticle extends ArticleListItem {
  popularity: number;
  categorySlugs: string[];
}

const authHeaders = (): Record<string, string> => ({
  apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
});

function pickTranslation(row: ArticleRow, locale: string): { title: string; excerpt: string; body: string } {
  const translations = row.article_translations ?? [];
  const ordered = [locale, ...FALLBACK_LOCALES];

  const pick = (field: "title" | "excerpt" | "body") =>
    ordered.map((candidate) => translations.find((item) => item.locale === candidate)?.[field]?.trim()).find(Boolean);

  return {
    title: pick("title") ?? row.slug,
    excerpt: pick("excerpt") ?? "",
    body: pick("body") ?? "",
  };
}

function pickCategoryName(row: CategoryRow, locale: string): string {
  const translations = row.category_translations ?? [];
  const ordered = [locale, ...FALLBACK_LOCALES];
  return ordered.map((candidate) => translations.find((item) => item.locale === candidate)?.name?.trim()).find(Boolean) ?? row.slug;
}

async function fetchArticleRows(): Promise<ArticleRow[]> {
  const url = new URL("/rest/v1/articles", env.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set("select", ARTICLE_INDEX_COLUMNS);
  url.searchParams.set("status", "eq.published");
  // بدون پوستر کارت تصویر شکسته می‌دهد؛ مثل اسلایدر صفحهٔ اصلی کنار گذاشته می‌شوند.
  url.searchParams.set("cover_image_path", "not.is.null");
  url.searchParams.set("order", "published_at.desc");
  url.searchParams.set("limit", String(MAX_ARTICLES));

  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
  return z.array(articleRowSchema).parse(await res.json());
}

async function fetchCategoryRows(ids: string[]): Promise<CategoryRow[]> {
  const valid = [...new Set(ids.filter((id) => categoryIdSchema.safeParse(id).success))];
  if (valid.length === 0) return [];

  const url = new URL("/rest/v1/categories", env.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set("select", CATEGORY_COLUMNS);
  url.searchParams.set("is_active", "eq.true");
  url.searchParams.set("id", `in.(${valid.map((id) => `"${id}"`).join(",")})`);

  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
  return z.array(categoryRowSchema).parse(await res.json());
}

interface ArticleIndex {
  items: IndexedArticle[];
  categories: ArticleCategoryFacet[];
}

async function loadArticleIndex(locale: string): Promise<ArticleIndex> {
  "use cache";
  cacheTag("articles", "articles-page");
  cacheTag("categories");
  cacheLife("minutes");

  const rows = await fetchArticleRows();
  const categoryIds = rows.flatMap((row) => (row.article_categories ?? []).map((entry) => entry.category_id));
  const categoryRows = await fetchCategoryRows(categoryIds);

  const categoryById = new Map<string, CategoryRow>();
  for (const category of categoryRows) categoryById.set(category.id, category);

  const items = rows.flatMap((row) => {
    const coverUrl = buildArticleCoverUrl(env.NEXT_PUBLIC_SUPABASE_URL, row.cover_image_path);
    if (!coverUrl) return [];

    const translation = pickTranslation(row, locale);
    const rowCategories = (row.article_categories ?? [])
      .map((entry) => categoryById.get(entry.category_id))
      .filter((category): category is CategoryRow => Boolean(category));
    const categorySlugs = [...new Set(rowCategories.map((category) => category.slug))];
    const categoryName = rowCategories.map((category) => pickCategoryName(category, locale)).find(Boolean) ?? "";

    return [
      {
        slug: row.slug,
        title: translation.title,
        excerpt: translation.excerpt,
        categoryName,
        coverUrl,
        publishedAt: row.published_at ?? "",
        popularity: row.popularity ?? 0,
        readingMinutes: estimateReadingMinutes(translation.body),
        categorySlugs,
      },
    ];
  });

  const counts = new Map<string, number>();
  for (const item of items) {
    for (const slug of item.categorySlugs) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }

  const categories = categoryRows
    .map((row) => ({
      slug: row.slug,
      name: pickCategoryName(row, locale),
      count: counts.get(row.slug) ?? 0,
    }))
    .filter((category) => category.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale));

  return { items, categories };
}

function matchesFilters(article: IndexedArticle, filters: ArticleFilters, locale: string): boolean {
  if (filters.categories.length > 0) {
    const selected = new Set(filters.categories);
    if (!article.categorySlugs.some((slug) => selected.has(slug))) return false;
  }

  if (filters.q) {
    const needle = filters.q.toLocaleLowerCase(locale);
    const haystack = `${article.title}\n${article.excerpt}`.toLocaleLowerCase(locale);
    if (!haystack.includes(needle)) return false;
  }

  return true;
}

function sortArticles(articles: IndexedArticle[], sort: ArticleSort): IndexedArticle[] {
  const sorted = [...articles];
  if (sort === "oldest") {
    sorted.sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  } else if (sort === "popular") {
    // محبوبیت برابر → جدیدترها بالاتر
    sorted.sort((a, b) => b.popularity - a.popularity || b.publishedAt.localeCompare(a.publishedAt));
  } else {
    sorted.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }
  return sorted;
}

async function loadArticlesPage(locale: string, filters: ArticleFilters, sort: ArticleSort, page: number): Promise<ArticlesPageData> {
  "use cache";
  cacheTag("articles", "articles-page");
  cacheTag("categories");
  cacheLife("minutes");

  const index = await loadArticleIndex(locale);
  const filtered = sortArticles(
    index.items.filter((article) => matchesFilters(article, filters, locale)),
    sort,
  );

  const start = (page - 1) * ARTICLES_PAGE_SIZE;

  return {
    articles: filtered.slice(start, start + ARTICLES_PAGE_SIZE).map((article) => ({
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      categoryName: article.categoryName,
      coverUrl: article.coverUrl,
      publishedAt: article.publishedAt,
      readingMinutes: article.readingMinutes,
    })),
    total: filtered.length,
    categories: index.categories,
  };
}

export async function getArticlesPage({
  locale,
  filters,
  sort,
  page,
}: {
  locale: string;
  filters: ArticleFilters;
  sort: ArticleSort;
  page: number;
}): Promise<ArticlesPageResult> {
  try {
    return { data: await loadArticlesPage(locale, filters, sort, page), status: "ok" };
  } catch (error) {
    console.error("[dal/articles-page] Failed to load articles:", error);
    return { data: null, status: "error" };
  }
}

/** تعداد کل مقاله‌ها برای هدر؛ خطا → 0 تا صفحهٔ فهرست نخوابد. */
export async function getArticlesTotalCount(locale: string): Promise<number> {
  try {
    const index = await loadArticleIndex(locale);
    return index.items.length;
  } catch {
    return 0;
  }
}
