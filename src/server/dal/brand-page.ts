import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { env } from "@/lib/env";
import type { BrandFilters, BrandListingParams } from "@/lib/brand-page/params";
import { productSchema, type CategoryPriceRange, type CategoryProduct } from "@/server/dal/category-page";

/**
 * لایهٔ دسترسی به RPC صفحهٔ برند.
 *
 * قرارداد get_brand_page:
 *  - p_slug / p_locale / p_filters / p_sort / p_page / p_page_size
 *  - p_filters فقط categories، in_stock و min_price/max_price را می‌پذیرد.
 *  - برند پیدانشده → null → صفحه ۴۰۴.
 *  - facetهای دسته/موجودی/قیمت از خود پاسخ می‌آیند؛ بازه‌های قیمت ساختهٔ
 *    کلاینت نیستند و محدوده‌شان با انتخاب دسته عوض نمی‌شود.
 *  - فقط کلید anon استفاده می‌شود؛ خطاها بیرون از توابع کش گرفته می‌شوند.
 */

const BRAND_RPC_PATH = "/rest/v1/rpc/get_brand_page";

const nullableString = z.string().nullish();
const nullableNumber = z.number().nullish();

const brandHeroSchema = z.object({
  name: z.string(),
  slug: z.string(),
  logo_path: nullableString,
  seo_title: nullableString,
  description: nullableString,
  website_url: nullableString,
  seo_description: nullableString,
});

const categoryFacetSchema = z.object({
  name: z.string(),
  slug: z.string(),
  count: z.number().int().nonnegative(),
});

const priceRangeSchema = z.object({
  sort_order: z.number().int(),
  min: nullableNumber,
  max: nullableNumber,
  count: z.number().int().nonnegative(),
});

const brandPageSchema = z.object({
  brand: brandHeroSchema,
  categories: z.array(categoryFacetSchema),
  stock: z.object({
    in_stock: z.number().int().nonnegative(),
    out_of_stock: z.number().int().nonnegative(),
  }),
  price_range: z.object({
    min_cents: nullableNumber,
    max_cents: nullableNumber,
  }),
  price_ranges: z.array(priceRangeSchema).nullish(),
  sort: z.string(),
  total: z.number().int().nonnegative(),
  product_count: z.number().int().nonnegative().optional(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
  products: z.array(productSchema),
});

export type BrandHero = z.infer<typeof brandHeroSchema>;
export type BrandCategoryFacet = z.infer<typeof categoryFacetSchema>;

export interface BrandPageData {
  brand: BrandHero;
  categories: BrandCategoryFacet[];
  stock: { inStock: number; outOfStock: number };
  priceRange: { minCents: number | null; maxCents: number | null };
  priceRanges: CategoryPriceRange[];
  sort: string;
  total: number;
  productCount: number;
  page: number;
  pageSize: number;
  products: CategoryProduct[];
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

async function callRpc(body: Record<string, unknown>): Promise<unknown | null> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}${BRAND_RPC_PATH}`, {
    method: "POST",
    headers: rpcHeaders(),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Brand RPC failed: ${response.status}`);
  const raw = await response.text();
  return raw ? JSON.parse(raw) : null;
}

function localeParam(locale: string): "fa" | "en" {
  return locale === "fa" ? "fa" : "en";
}

function rpcFilters(filters: BrandFilters) {
  return {
    categories: filters.categories,
    in_stock: filters.inStock,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
  };
}

function normalizePriceRanges(ranges: z.infer<typeof priceRangeSchema>[] | null | undefined): CategoryPriceRange[] {
  return (ranges ?? []).map((range) => ({
    sortOrder: range.sort_order,
    min: range.min ?? null,
    max: range.max ?? null,
    count: range.count,
  }));
}

/** فقط `brand` و تعداد کل برای هدر و SEO؛ باقی پاسخ با همین کش کوتاه می‌آید. */
async function loadBrandHero(slug: string, locale: string): Promise<{ brand: BrandHero; productCount: number } | null> {
  "use cache";
  cacheTag("brands", `brand:${slug}`);
  cacheTag("products");
  cacheLife("storefront");

  const raw = await callRpc({
    p_slug: slug,
    p_locale: localeParam(locale),
    p_filters: {},
    p_sort: "newest",
    p_page: 1,
    p_page_size: 1,
  });
  if (raw == null) return null;
  const parsed = brandPageSchema.safeParse(raw);
  if (!parsed.success) throw new Error("Invalid brand hero response");
  return { brand: parsed.data.brand, productCount: parsed.data.product_count ?? parsed.data.total };
}

export async function getBrandHero(slug: string, locale: string): Promise<{ data: { brand: BrandHero; productCount: number } | null; status: DataStatus }> {
  try {
    return { data: await loadBrandHero(slug, locale), status: "ok" };
  } catch {
    return { data: null, status: "error" };
  }
}

async function loadBrandPage({ slug, locale, params, pageSize }: { slug: string; locale: string; params: BrandListingParams; pageSize: number }): Promise<BrandPageData | null> {
  "use cache";
  cacheTag("brand-page", `brand:${slug}`);
  cacheTag("products");
  cacheLife("minutes");

  const raw = await callRpc({
    p_slug: slug,
    p_locale: localeParam(locale),
    p_filters: rpcFilters(params.filters),
    p_sort: params.sort,
    p_page: params.page,
    p_page_size: pageSize,
  });
  if (raw == null) return null;
  const parsed = brandPageSchema.safeParse(raw);
  if (!parsed.success) throw new Error("Invalid brand page response");

  return {
    brand: parsed.data.brand,
    categories: parsed.data.categories,
    stock: {
      inStock: parsed.data.stock.in_stock,
      outOfStock: parsed.data.stock.out_of_stock,
    },
    priceRange: {
      minCents: parsed.data.price_range.min_cents ?? null,
      maxCents: parsed.data.price_range.max_cents ?? null,
    },
    priceRanges: normalizePriceRanges(parsed.data.price_ranges),
    sort: parsed.data.sort,
    total: parsed.data.total,
    productCount: parsed.data.product_count ?? parsed.data.total,
    page: parsed.data.page,
    pageSize: parsed.data.page_size,
    products: parsed.data.products,
  };
}

/**
 * فهرست محصولات برند با facetها و صفحه‌بندی — کش کوتاه با کلید کامل درخواست.
 * خطا بیرون کش گرفته می‌شود تا کش نشود و تلاش دوباره ممکن بماند.
 */
export async function getBrandPageListing({ slug, locale, params, pageSize }: { slug: string; locale: string; params: BrandListingParams; pageSize: number }): Promise<{ data: BrandPageData | null; status: DataStatus }> {
  try {
    return { data: await loadBrandPage({ slug, locale, params, pageSize }), status: "ok" };
  } catch {
    return { data: null, status: "error" };
  }
}
