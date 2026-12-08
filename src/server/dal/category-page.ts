import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { env } from "@/lib/env";
import type { CategoryFilters, CategoryListingParams } from "@/lib/category-page/params";
import type { ProductSummary } from "@/server/dal/products";

/**
 * لایه‌ی دسترسی به RPC صفحهٔ دسته.
 *
 * قرارداد سند client-category-page.md:
 *  - مسیر /category/<slug> برای زیردسته و سر‌دسته یکی است.
 *  - اول get_root_category_page صدا زده می‌شود؛ اگر null بود، زیردسته است و
 *    get_category_page صدا زده می‌شود.
 *  - تمام فیلتر/مرتب‌سازی/صفحه‌بندی در دیتابیس انجام می‌شود.
 *  - فقط کلید anon استفاده می‌شود (service role اینجا نیست و نباید هم باشد).
 *  - slug ریشه یا دستهٔ پیدانشده → جواب null → صفحه ۴۰۴
 *
 * کش:
 *  - هدر زیردسته (اطلاعات ثابت) با کش طولانی.
 *  - پاسخ کامل سر‌دسته (شامل محصولات) و فهرست فیلترشده/بازه‌های قیمت با کش
 *    کوتاه و کلید کامل درخواست.
 *  - خطاها بیرون از توابع کش‌شده گرفته می‌شوند تا هیچ نتیجهٔ خطایی کش نشود.
 */

const LEAF_RPC_PATH = "/rest/v1/rpc/get_category_page";
const ROOT_RPC_PATH = "/rest/v1/rpc/get_root_category_page";
const PRICE_RANGES_RPC_PATH = "/rest/v1/rpc/get_category_price_ranges";

const nullableString = z.string().nullish();
const nullableNumber = z.number().nullish();

const categorySchema = z.object({
  slug: z.string(),
  name: z.string(),
  parent_slug: nullableString,
  parent_name: nullableString,
  tagline: nullableString,
  hero_image_path: nullableString,
});

const filterOptionSchema = z.object({
  value: z.string(),
  count: z.number().int().nonnegative(),
});

const filterSchema = z.object({
  code: z.string(),
  name: z.string(),
  // مقدار ناشناخته را به‌جای شکستن کل صفحه، مثل enum نمایش می‌دهیم.
  type: z.string().nullish(),
  unit: nullableString,
  selected: z.array(z.string()).nullish(),
  options: z.array(filterOptionSchema).nullish(),
});

const brandSchema = z.object({
  slug: z.string(),
  name: z.string(),
  count: z.number().int().nonnegative(),
});

export const productSchema = z.object({
  slug: z.string(),
  name: z.string(),
  brand: nullableString,
  brand_slug: nullableString,
  image_path: nullableString,
  price_cents: z.number(),
  compare_at_cents: nullableNumber,
  avg_rating: nullableNumber,
  review_count: z.number().int().nonnegative(),
  in_stock: z.boolean(),
});

const pageSchema = z.object({
  category: categorySchema,
  filters: z.array(filterSchema),
  brands: z.array(brandSchema),
  stock: z.object({
    in_stock: z.number().int().nonnegative(),
    out_of_stock: z.number().int().nonnegative(),
  }),
  price_range: z.object({
    // با نتیجهٔ خالی، RPC هر دو کران را null برمی‌گرداند.
    min_cents: nullableNumber,
    max_cents: nullableNumber,
  }),
  sort: z.string(),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
  products: z.array(productSchema),
});

const rootCategorySchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: nullableString,
  tagline: nullableString,
  hero_image_path: nullableString,
  image_alt: nullableString,
  seo_title: nullableString,
  seo_description: nullableString,
});

const subcategorySchema = z.object({
  slug: z.string(),
  name: z.string(),
  tagline: nullableString,
  image_path: nullableString,
  product_count: z.number().int().nonnegative(),
});

const rootBrandSchema = z.object({
  slug: z.string(),
  name: z.string(),
  logo_path: nullableString,
  product_count: z.number().int().nonnegative(),
});

const rootArticleSchema = z.object({
  slug: z.string(),
  kind: nullableString,
  cover_image_path: nullableString,
  published_at: nullableString,
  title: z.string(),
  excerpt: nullableString,
});

const rootPageSchema = z.object({
  category: rootCategorySchema,
  subcategories: z.array(subcategorySchema).nullish(),
  product_count: z.number().int().nonnegative(),
  bestsellers: z.array(productSchema).nullish(),
  newest: z.array(productSchema).nullish(),
  brands: z.array(rootBrandSchema).nullish(),
  articles: z.array(rootArticleSchema).nullish(),
});

const priceRangesSchema = z.object({
  total: z.number().int().nonnegative(),
  ranges: z
    .array(
      z.object({
        sort_order: z.number().int(),
        min: nullableNumber,
        max: nullableNumber,
        count: z.number().int().nonnegative(),
      }),
    )
    .nullish(),
});

export type CategoryHero = z.infer<typeof categorySchema>;
export type CategoryFilterFacet = Omit<z.infer<typeof filterSchema>, "selected" | "options"> & {
  selected: string[];
  options: Array<{ value: string; count: number }>;
};
export type CategoryBrandFacet = z.infer<typeof brandSchema>;
export type CategoryProduct = z.infer<typeof productSchema>;
export type RootCategory = z.infer<typeof rootCategorySchema>;
export type RootSubcategory = z.infer<typeof subcategorySchema>;
export type RootBrand = z.infer<typeof rootBrandSchema>;
export type RootArticle = z.infer<typeof rootArticleSchema>;

export interface CategoryPriceRange {
  sortOrder: number;
  /** سنت — null یعنی بدون کران */
  min: number | null;
  max: number | null;
  count: number;
}

export interface CategoryPageData {
  category: CategoryHero;
  filters: CategoryFilterFacet[];
  brands: CategoryBrandFacet[];
  stock: { inStock: number; outOfStock: number };
  priceRange: { minCents: number | null; maxCents: number | null };
  sort: string;
  total: number;
  page: number;
  pageSize: number;
  products: CategoryProduct[];
}

/** آمادهٔ رندر با ProductCard — id و امتیاز از دو منبع متفاوت می‌آیند. */
export interface CategoryProductCardData {
  product: ProductSummary;
  rating: number | null;
  reviewCount: number;
}

export interface RootCategoryData {
  category: RootCategory;
  subcategories: RootSubcategory[];
  productCount: number;
  bestsellers: CategoryProduct[];
  newest: CategoryProduct[];
  brands: RootBrand[];
  articles: RootArticle[];
}

type DataStatus = "ok" | "error";

function rpcHeaders(): Record<string, string> {
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

async function callRpc(
  path: string,
  body: Record<string, unknown>,
  options: { noStore?: boolean } = {},
): Promise<unknown | null> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}${path}`, {
    method: "POST",
    headers: rpcHeaders(),
    body: JSON.stringify(body),
    ...(options.noStore ? { cache: "no-store" as const } : {}),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Category RPC failed: ${response.status}`);
  const raw = await response.text();
  return raw ? JSON.parse(raw) : null;
}

function localeParam(locale: string): "fa" | "en" {
  return locale === "fa" ? "fa" : "en";
}

function rpcBody({
  slug,
  locale,
  params,
  pageSize,
}: {
  slug: string;
  locale: string;
  params: CategoryListingParams;
  pageSize: number;
}) {
  return {
    p_slug: slug,
    p_locale: localeParam(locale),
    p_filters: {
      brands: params.filters.brands,
      in_stock: params.filters.inStock,
      min_price: params.filters.minPrice,
      max_price: params.filters.maxPrice,
      specs: params.filters.specs,
    },
    p_sort: params.sort,
    p_page: params.page,
    p_page_size: pageSize,
  };
}

type PriceRangeFilters = Pick<CategoryFilters, "brands" | "inStock" | "specs">;

/**
 * فیلترهای بازه‌های قیمت: بدون قیمت انتخاب‌شده، تا شمارش‌ها با بقیه فیلترها
 * هماهنگ بمانند و انتخاب قیمت باعث ساخت کلید کش بی‌ربط نشود.
 */
function priceRangeFilters(filters: CategoryFilters): PriceRangeFilters {
  return {
    brands: filters.brands,
    inStock: filters.inStock,
    specs: filters.specs,
  };
}

/** تصویر هدر و تصاویر محصول از باکت عمومی Supabase می‌آیند. */
export function buildCategoryPageImageUrl(
  bucket: "categories" | "products",
  imagePath: string | null | undefined,
): string | null {
  const raw = imagePath?.trim();
  if (!raw) return null;
  const key = raw.replace(new RegExp(`^${bucket}/`), "").replace(/^\/+/, "");
  if (!key) return null;
  return `${env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${bucket}/${encodeURI(key)}`;
}

/** نگاشت محصول RPC به قرارداد کارت محصول؛ id از جدول products می‌آید. */
export function mapCategoryProduct(item: CategoryProduct, id: string): ProductSummary {
  const imageUrl = buildCategoryPageImageUrl("products", item.image_path);
  return {
    id,
    slug: item.slug,
    name: item.name,
    // RPC نام را قبل از برگشت، با همان locale درخواست‌شده ترجمه می‌کند.
    nameFa: null,
    price: item.price_cents / 100,
    compareAtPrice:
      item.compare_at_cents != null && item.compare_at_cents > item.price_cents
        ? item.compare_at_cents / 100
        : null,
    isNew: false,
    image: imageUrl ? { url: imageUrl, alt: item.name } : null,
    stock: item.in_stock ? 1 : 0,
    inStock: item.in_stock,
  };
}

/** نگاشت کامل کارت: id تأییدشده + امتیاز واقعی RPC. */
export function mapCategoryProductCard(
  item: CategoryProduct,
  id: string,
): CategoryProductCardData {
  return {
    product: mapCategoryProduct(item, id),
    rating: item.avg_rating ?? null,
    reviewCount: item.review_count,
  };
}

/** یکسان‌سازی فیلترها تا UI همیشه آرایه/رشته امن بگیرد. */
function normalizeFilter(filter: z.infer<typeof filterSchema>): CategoryFilterFacet {
  return {
    code: filter.code,
    name: filter.name,
    type: filter.type ?? "enum",
    unit: filter.unit ?? null,
    selected: filter.selected ?? [],
    options: filter.options ?? [],
  };
}

async function loadCategoryHero(
  slug: string,
  locale: string,
): Promise<{ category: CategoryHero; total: number } | null> {
  "use cache";
  cacheTag("categories", `category:${slug}`);
  cacheTag("products");
  cacheLife("storefront");

  const data = await callRpc(LEAF_RPC_PATH, {
    p_slug: slug,
    p_locale: localeParam(locale),
    p_filters: {},
    p_sort: "newest",
    p_page: 1,
    p_page_size: 1,
  });
  if (data == null) return null;
  const parsed = pageSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid category page response");
  return { category: parsed.data.category, total: parsed.data.total };
}

/**
 * هدر زیردسته — اطلاعات ثابت، قابل کش طولانی.
 * خطاها بیرون تابع کش گرفته می‌شوند تا نتیجهٔ خطا کش نشود.
 */
export async function getCategoryPageHero(
  slug: string,
  locale: string,
): Promise<{ category: CategoryHero | null; total: number; status: DataStatus }> {
  try {
    const result = await loadCategoryHero(slug, locale);
    return { category: result?.category ?? null, total: result?.total ?? 0, status: "ok" };
  } catch {
    return { category: null, total: 0, status: "error" };
  }
}

async function loadRootCategory(slug: string, locale: string): Promise<RootCategoryData | null> {
  "use cache";
  cacheTag("categories", `category:${slug}`);
  cacheTag("products");
  cacheTag("brands");
  cacheTag("articles");
  cacheLife("minutes");

  const data = await callRpc(ROOT_RPC_PATH, {
    p_slug: slug,
    p_locale: localeParam(locale),
  });
  if (data == null) return null;
  const parsed = rootPageSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid root category page response");
  const row = parsed.data;
  return {
    category: row.category,
    subcategories: row.subcategories ?? [],
    productCount: row.product_count,
    bestsellers: row.bestsellers ?? [],
    newest: row.newest ?? [],
    brands: row.brands ?? [],
    articles: row.articles ?? [],
  };
}

/**
 * سر‌دسته — پاسخ کامل صفحه (هدر، زیردسته‌ها، محصولات، برندها و مقالات).
 * کش کوتاه با کلید slug+locale؛ خطا کش نمی‌شود.
 */
export async function getRootCategoryPage(
  slug: string,
  locale: string,
): Promise<{ data: RootCategoryData | null; status: DataStatus }> {
  try {
    return { data: await loadRootCategory(slug, locale), status: "ok" };
  } catch {
    return { data: null, status: "error" };
  }
}

async function loadListing({
  slug,
  locale,
  params,
  pageSize,
}: {
  slug: string;
  locale: string;
  params: CategoryListingParams;
  pageSize: number;
}): Promise<CategoryPageData | null> {
  "use cache";
  cacheTag("category-page", `category:${slug}`);
  cacheTag("products");
  cacheLife("minutes");

  const raw = await callRpc(LEAF_RPC_PATH, rpcBody({ slug, locale, params, pageSize }));
  if (raw == null) return null;
  const parsed = pageSchema.safeParse(raw);
  if (!parsed.success) throw new Error("Invalid category page response");
  return {
    category: parsed.data.category,
    filters: parsed.data.filters.map(normalizeFilter),
    brands: parsed.data.brands,
    stock: {
      inStock: parsed.data.stock.in_stock,
      outOfStock: parsed.data.stock.out_of_stock,
    },
    priceRange: {
      minCents: parsed.data.price_range.min_cents ?? null,
      maxCents: parsed.data.price_range.max_cents ?? null,
    },
    sort: parsed.data.sort,
    total: parsed.data.total,
    page: parsed.data.page,
    pageSize: parsed.data.page_size,
    products: parsed.data.products,
  };
}

/**
 * فهرست محصولات با تمام facetها و صفحه‌بندی — با کلید کامل درخواست و کش کوتاه.
 * خطا بیرون کش گرفته می‌شود تا دوباره تلاش ممکن بماند.
 */
export async function getCategoryPageListing({
  slug,
  locale,
  params,
  pageSize,
}: {
  slug: string;
  locale: string;
  params: CategoryListingParams;
  pageSize: number;
}): Promise<{ data: CategoryPageData | null; status: DataStatus }> {
  try {
    return { data: await loadListing({ slug, locale, params, pageSize }), status: "ok" };
  } catch {
    return { data: null, status: "error" };
  }
}

async function loadPriceRanges(
  slug: string,
  filters: PriceRangeFilters,
): Promise<{ ranges: CategoryPriceRange[]; total: number }> {
  "use cache";
  cacheTag("category-page", `category:${slug}`);
  cacheTag("products");
  cacheLife("minutes");

  const raw = await callRpc(PRICE_RANGES_RPC_PATH, {
    p_slug: slug,
    p_filters: {
      brands: filters.brands,
      in_stock: filters.inStock,
      specs: filters.specs,
    },
  });
  const parsed = priceRangesSchema.safeParse(raw);
  if (!parsed.success) throw new Error("Invalid category price ranges response");
  return {
    total: parsed.data.total,
    ranges: (parsed.data.ranges ?? []).map((range) => ({
      sortOrder: range.sort_order,
      min: range.min ?? null,
      max: range.max ?? null,
      count: range.count,
    })),
  };
}

/** بازه‌های قیمت آمادهٔ همان دسته، هماهنگ با برند/موجودی/مشخصات انتخاب‌شده. */
export async function getCategoryPriceRanges({
  slug,
  filters,
}: {
  slug: string;
  filters: CategoryFilters;
}): Promise<{ ranges: CategoryPriceRange[]; total: number; status: DataStatus }> {
  try {
    return { ...(await loadPriceRanges(slug, priceRangeFilters(filters))), status: "ok" };
  } catch {
    return { ranges: [], total: 0, status: "error" };
  }
}

const productIdSchema = z.object({
  id: z.string(),
  slug: z.string(),
});

/**
 * RPC محصولات فقط اسلاگ برمی‌گرداند، ولی سبد/علاقه‌مندی با id کار می‌کند.
 * idها را با یک کوئری دسته‌ای از جدول عمومی products می‌گیریم.
 */
async function loadProductIdsBySlugs(slugs: string[]): Promise<Record<string, string>> {
  "use cache";
  cacheTag("products");
  cacheLife("storefront");

  if (slugs.length === 0) return {};
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const response = await fetch(
    `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/products?select=id,slug&slug=in.(${slugs.join(",")})`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) throw new Error(`Product ids failed: ${response.status}`);
  const rows = z.array(productIdSchema).parse(await response.json());
  return Object.fromEntries(rows.map((row) => [row.slug, row.id]));
}

export async function getCategoryProductIds(
  slugs: string[],
): Promise<{ ids: Record<string, string>; status: DataStatus }> {
  const valid = [...new Set(slugs)]
    .filter((slug) => /^[a-z0-9-]+$/i.test(slug))
    .sort();
  try {
    return { ids: await loadProductIdsBySlugs(valid), status: "ok" };
  } catch {
    return { ids: {}, status: "error" };
  }
}
