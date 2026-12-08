import { z } from "zod";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/lib/env";
import { buildArticleCoverUrl } from "@/lib/articles/paths";

/**
 * لایهٔ دسترسی به دادههای مقالات (DAL).
 *
 * اسکیمای فعلی:
 *   articles              → id, slug, cover_image_path, author_name, published_at, status
 *   article_translations  → article_id, locale, title, excerpt, body
 *
 * فقط مقالات منتشرشده (`status = published`) خوانده میشوند، متنها از ترجمهٔ
 * همان زبان میآیند و پوستر قبل از رسیدن به UI به URL عمومی امن تبدیل میشود.
 * کارت صفحهٔ اصلی عکس، عنوان/لینک، تاریخ و نویسنده دارد. مقالات بدون پوستر
 * حذف میشوند تا تصویر شکسته رندر نشود. داده عمومی است و کش میشود؛ خطای
 * دیتابیس بیرون از کش به status=error تبدیل میشود تا کش نشود.
 */

/** سقف مقالات اسلایدر صفحهٔ اصلی */
const MAX_HOME_ARTICLES = 8;

/** ترتیب fallback ترجمه وقتی زبان درخواستی موجود نیست */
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
  author_name: z.string().nullish(),
  published_at: z.string().nullish(),
  popularity: z.number().nullish(),
  article_translations: z.array(translationSchema).nullish(),
  article_categories: z.array(z.object({ category_id: z.string().min(1) })).nullish(),
});

const articleDetailRowSchema = z.object({
  slug: z.string().min(1),
  title: z.string().nullish(),
  excerpt: z.string().nullish(),
  body: z.string().nullish(),
  cover_image_path: z.string().nullish(),
  author_name: z.string().nullish(),
  published_at: z.string().nullish(),
  categories: z
    .array(z.object({ name: z.string().nullish(), category_slug: z.string().nullish() }))
    .nullish(),
  related: z
    .array(
      z.object({
        slug: z.string().min(1),
        title: z.string().nullish(),
        excerpt: z.string().nullish(),
        cover_image_path: z.string().nullish(),
        published_at: z.string().nullish(),
        categories: z
          .array(z.object({ name: z.string().nullish(), slug: z.string().nullish() }))
          .nullish(),
      }),
    )
    .nullish(),
});

type ArticleDetailRow = z.infer<typeof articleDetailRowSchema>;

const categoryRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  category_translations: z
    .array(z.object({ locale: z.string().min(1), name: z.string().nullish() }))
    .nullish(),
});

type ArticleRow = z.infer<typeof articleRowSchema>;
type CategoryRow = z.infer<typeof categoryRowSchema>;

const ARTICLE_COLUMNS =
  "id,slug,cover_image_path,author_name,published_at,popularity,article_translations(locale,title,excerpt,body),article_categories(category_id)";
const CATEGORY_COLUMNS = "id,slug,category_translations(locale,name)";
const ARTICLE_DETAIL_RPC_PATH = "/rest/v1/rpc/get_article_detail";

/** شناسه‌های UUID دیتابیس؛ ورودی غیرمنتظره به کوئری نمی‌رسد. */
const categoryIdSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

/** اسلاگ فقط از حروف/اعداد لاتین و خط تیره تشکیل میشود (ورودی مسیر کاربر) */
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** میانگین سرعت مطالعه برای تخمین زمان خواندن */
const READING_WORDS_PER_MINUTE = 200;

/** تخمین زمان مطالعه از متن مقاله؛ دست‌کم یک دقیقه. */
export function estimateReadingMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / READING_WORDS_PER_MINUTE));
}

/** قرارداد UI: همان چیزی که کارت مقاله نیاز دارد */
export interface HomeArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** نام دستهٔ مرتبط مقاله برای برچسب کارت؛ نبود دسته → رشتهٔ خالی. */
  categoryName: string;
  coverImageUrl: string;
  authorName: string;
  publishedAt: string;
  popularity: number;
  readingMinutes: number;
}

export interface HomeArticlesResult {
  articles: HomeArticle[];
  status: "ok" | "error";
}

/** دستهٔ مقاله به زبان جاری؛ نام برای برچسب و اسلاگ برای لینک فیلتر فهرست. */
export interface ArticleCategoryRef {
  slug: string;
  name: string;
}

/** مقالات مرتبط همان‌طور که get_article_detail برمی‌گرداند. */
export interface RelatedArticle {
  slug: string;
  title: string;
  excerpt: string;
  /** نام دستهٔ article به زبان جاری؛ نبود دسته → رشتهٔ خالی. */
  categoryName: string;
  coverImageUrl: string;
  publishedAt: string;
}

/** قرارداد UI: صفحهٔ جزئیات یک مقاله */
export interface ArticleDetail {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverImageUrl: string | null;
  authorName: string;
  publishedAt: string;
  categories: ArticleCategoryRef[];
  related: RelatedArticle[];
}

export interface ArticleDetailResult {
  article: ArticleDetail | null;
  status: "ok" | "error";
}

/** نام دسته به زبان درخواستی، بعد en، بعد fa؛ اگر هیچکدام نبود اسلاگ */
function pickCategoryName(row: CategoryRow, locale: string): string {
  const translations = row.category_translations ?? [];
  const ordered = [locale, ...FALLBACK_LOCALES];
  return ordered.map((candidate) => translations.find((item) => item.locale === candidate)?.name?.trim()).find(Boolean) ?? row.slug;
}

/** ترجمهٔ زبان درخواستی، بعد en، بعد fa؛ اگر هیچ‌کدام نبود اسلاگ */
function pickTranslation(
  row: ArticleRow,
  locale: string,
): { title: string; excerpt: string; body: string } {
  const translations = row.article_translations ?? [];
  const ordered = [locale, ...FALLBACK_LOCALES];

  const pick = (field: "title" | "excerpt" | "body") =>
    ordered
      .map((candidate) => translations.find((item) => item.locale === candidate)?.[field]?.trim())
      .find(Boolean);

  return {
    title: pick("title") ?? row.slug,
    excerpt: pick("excerpt") ?? "",
    body: pick("body") ?? "",
  };
}

/**
 * ردیفهای منتشرشده را از PostgREST میخواند.
 * فیلترها فقط از همین فایل میآیند (هیچ ورودی خام کاربر به کوئری نمیرسد).
 * خطای شبکه/شکل داده → null تا فراخوان وضعیت error را تشخیص دهد.
 */
async function fetchPublishedArticleRows(limit = MAX_HOME_ARTICLES): Promise<ArticleRow[] | null> {
  const url = new URL("/rest/v1/articles", env.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set("select", ARTICLE_COLUMNS);
  url.searchParams.set("status", "eq.published");
  // فقط مقالاتی که پوستر دارند وارد اسلایدر شوند تا تصویر شکسته رندر نشود.
  url.searchParams.set("cover_image_path", "not.is.null");
  url.searchParams.set("order", "published_at.desc");
  url.searchParams.set("limit", String(limit));

  try {
    const res = await fetch(url, {
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
      },
    });
    if (!res.ok) {
      console.error(`[dal/articles] Supabase responded ${res.status}`);
      return null;
    }
    return z.array(articleRowSchema).parse(await res.json());
  } catch (error) {
    console.error("[dal/articles] Failed to load articles:", error);
    return null;
  }
}

/** ردیف دیتابیس → قرارداد کارت مقاله؛ مقالات بدون پوستر null می‌شوند. */
function toHomeArticle(row: ArticleRow, locale: string, categoryNames: Map<string, string>): HomeArticle | null {
  const coverImageUrl = buildArticleCoverUrl(env.NEXT_PUBLIC_SUPABASE_URL, row.cover_image_path);
  if (!coverImageUrl) return null;

  const translation = pickTranslation(row, locale);
  const categoryName =
    (row.article_categories ?? []).map((entry) => categoryNames.get(entry.category_id)).find(Boolean) ?? "";
  return {
    id: row.id,
    slug: row.slug,
    title: translation.title,
    excerpt: translation.excerpt,
    categoryName,
    coverImageUrl,
    authorName: row.author_name?.trim() ?? "",
    publishedAt: row.published_at ?? "",
    popularity: row.popularity ?? 0,
    readingMinutes: estimateReadingMinutes(translation.body),
  };
}

/** نام دسته‌های به‌کاررفته در ردیف‌ها؛ شناسه‌ها فقط از خود دیتابیس می‌آیند. */
async function fetchCategoryRows(ids: string[]): Promise<CategoryRow[] | null> {
  const valid = [...new Set(ids.filter((id) => categoryIdSchema.safeParse(id).success))];
  if (valid.length === 0) return [];

  const url = new URL("/rest/v1/categories", env.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set("select", CATEGORY_COLUMNS);
  url.searchParams.set("is_active", "eq.true");
  url.searchParams.set("id", `in.(${valid.map((id) => `"${id}"`).join(",")})`);

  try {
    const res = await fetch(url, {
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
      },
    });
    if (!res.ok) {
      console.error(`[dal/articles] Supabase responded ${res.status}`);
      return null;
    }
    return z.array(categoryRowSchema).parse(await res.json());
  } catch (error) {
    console.error("[dal/articles] Failed to load article categories:", error);
    return null;
  }
}

async function resolveCategoryNames(rows: ArticleRow[], locale: string): Promise<Map<string, string>> {
  const ids = rows.flatMap((row) => (row.article_categories ?? []).map((entry) => entry.category_id));
  const categories = await fetchCategoryRows(ids);
  if (!categories) throw new Error("Failed to load article categories");
  return new Map(categories.map((row) => [row.id, pickCategoryName(row, locale)]));
}

async function loadHomeArticles(locale: string): Promise<HomeArticle[]> {
  "use cache";
  cacheTag("articles");
  cacheTag("categories");
  cacheLife("content");

  const rows = await fetchPublishedArticleRows();
  // خطا پرتاب می‌شود تا وارد کش نشود و درخواست بعدی دوباره تلاش کند.
  if (!rows) throw new Error("Failed to load articles");

  const categoryNames = await resolveCategoryNames(rows, locale);
  return rows.flatMap((row) => {
    const article = toHomeArticle(row, locale, categoryNames);
    return article ? [article] : [];
  });
}

/** همان الگوی برندها: فقط دادهٔ موفق کش میشود، خطا کش نمیشود. */
export async function getHomeArticles(locale: string): Promise<HomeArticlesResult> {
  try {
    return { articles: await loadHomeArticles(locale), status: "ok" };
  } catch {
    return { articles: [], status: "error" };
  }
}

const readingRowSchema = z.object({
  slug: z.string().min(1),
  article_translations: z.array(translationSchema).nullish(),
});

/**
 * زمان مطالعه برای کارت‌های مقاله‌ای که از RPC می‌آیند (مثل صفحهٔ سر‌دسته) و
 * بدنهٔ متن را همراه ندارند؛ یک کوئری برای همهٔ اسلاگ‌ها. خطا → نقشهٔ خالی تا
 * کارت بدون زمان مطالعه رندر شود.
 */
async function loadArticleReadingMinutes(slugs: string[], locale: string): Promise<Record<string, number>> {
  "use cache";
  cacheTag("articles", ...slugs.map((slug) => `article:${slug}`));
  cacheLife("content");

  const valid = slugs.filter((slug) => slugSchema.safeParse(slug).success);
  if (valid.length === 0) return {};

  const url = new URL("/rest/v1/articles", env.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set("select", "slug,article_translations(locale,body)");
  url.searchParams.set("slug", `in.(${valid.map((slug) => `"${slug}"`).join(",")})`);

  const res = await fetch(url, {
    headers: {
      apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
    },
  });
  if (!res.ok) throw new Error(`Supabase responded ${res.status}`);

  const rows = z.array(readingRowSchema).parse(await res.json());
  const ordered = [locale, ...FALLBACK_LOCALES];

  return Object.fromEntries(
    rows.map((row) => {
      const body = ordered.map((candidate) => row.article_translations?.find((item) => item.locale === candidate)?.body?.trim()).find(Boolean) ?? "";
      return [row.slug, estimateReadingMinutes(body)];
    }),
  );
}

export async function getArticleReadingMinutes(slugs: string[], locale: string): Promise<Record<string, number>> {
  try {
    return await loadArticleReadingMinutes(slugs, locale);
  } catch {
    return {};
  }
}

/**
 * get_article_detail: جزئیات، دسته‌ها و مقالات مرتبط را یک‌جا می‌دهد؛
 * اسلاگ نامعتبر یا مقالهٔ ناموجود → null تا صفحه notFound() شود.
 */
async function fetchArticleDetailRow(slug: string, locale: string): Promise<ArticleDetailRow | null> {
  if (!slugSchema.safeParse(slug).success) return null;

  const url = new URL(ARTICLE_DETAIL_RPC_PATH, env.NEXT_PUBLIC_SUPABASE_URL);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_slug: slug, p_locale: locale }),
    });
    if (!res.ok) {
      console.error(`[dal/articles] Supabase responded ${res.status}`);
      throw new Error(`Supabase responded ${res.status}`);
    }
    // پاسخ مقالهٔ ناموجود null است؛ JSON خالی نباید وارد کش شود.
    const json: unknown = await res.json();
    if (json == null) return null;
    return articleDetailRowSchema.parse(json);
  } catch (error) {
    console.error("[dal/articles] Failed to load article:", error);
    throw new Error("Failed to load article");
  }
}

async function loadArticleDetail(slug: string, locale: string): Promise<ArticleDetail | null> {
  "use cache";
  cacheTag("articles", `article:${slug}`);
  cacheTag("categories");
  cacheLife("content");

  const row = await fetchArticleDetailRow(slug, locale);
  if (!row) return null;

  const categories = (row.categories ?? []).flatMap((category) =>
    category.category_slug
      ? [{ slug: category.category_slug, name: category.name?.trim() || category.category_slug }]
      : [],
  );

  // فقط مقالاتی که پوستر قابل ساخت دارند؛ بقیه تصویر شکسته می‌دهند.
  const related = (row.related ?? []).flatMap((item) => {
    const coverImageUrl = buildArticleCoverUrl(env.NEXT_PUBLIC_SUPABASE_URL, item.cover_image_path);
    if (!coverImageUrl) return [];
    return [
      {
        slug: item.slug,
        title: item.title?.trim() || item.slug,
        excerpt: item.excerpt ?? "",
        categoryName: (item.categories ?? []).map((category) => category.name?.trim() || category.slug).find(Boolean) ?? "",
        coverImageUrl,
        publishedAt: item.published_at ?? "",
      },
    ];
  });

  return {
    slug: row.slug,
    title: row.title?.trim() || row.slug,
    excerpt: row.excerpt ?? "",
    body: row.body ?? "",
    coverImageUrl: buildArticleCoverUrl(env.NEXT_PUBLIC_SUPABASE_URL, row.cover_image_path),
    authorName: row.author_name?.trim() ?? "",
    publishedAt: row.published_at ?? "",
    categories,
    related,
  };
}

/** خطای دیتابیس پرتاب میشود و کش نمیشود؛ مقالهٔ ناموجود null کش میشود. */
export async function getArticleBySlug(
  slug: string,
  locale: string,
): Promise<ArticleDetailResult> {
  try {
    return { article: await loadArticleDetail(slug, locale), status: "ok" };
  } catch {
    return { article: null, status: "error" };
  }
}
