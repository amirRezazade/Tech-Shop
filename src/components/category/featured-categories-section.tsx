import { getTranslations } from "next-intl/server";
import { env } from "@/lib/env";
import { buildCategoryImageUrl } from "@/lib/categories/paths";
import { categoryHref, categoryName, flattenCategoryTree, type CategoryNode } from "@/lib/category-tree";
import { CategoryCard } from "./category-card";
import { CategorySectionHeader } from "./category-section-header";

const FEATURED_LIMIT = 10;

/**
 * ۱۰ زیردسته‌ای که بیشترین محصول را دارند.
 * تعدادها جمع‌شده با زیردسته‌ها هستند و بدون دادهٔ شمارش، این بخش نمایش داده
 * نمی‌شود تا ترتیب دلخواه و بدون پشتوانه ساخته نشود.
 */
export async function FeaturedCategoriesSection({ tree, counts, dir, locale }: { tree: CategoryNode[]; counts: Record<string, number> | null; dir: "rtl" | "ltr"; locale: string }) {
  const t = await getTranslations("category.featured");
  const cardsT = await getTranslations("category.cards");
  if (!counts) return null;

  const featured = flattenCategoryTree(tree)
    .filter((entry) => entry.parent !== null)
    .map((entry) => ({ entry, count: counts[entry.id] ?? 0 }))
    .filter(({ count }) => count > 0)
    .sort((first, second) => second.count - first.count)
    .slice(0, FEATURED_LIMIT);

  if (featured.length === 0) return null;

  return (
    <section dir={dir} aria-labelledby="featured-categories-title" className="bg-background">
      <div className="mx-auto max-w-[90rem] px-3 pb-12 xs:px-4 sm:px-6 sm:pb-16">
        <CategorySectionHeader id="featured-categories-title" title={t("title")} subtitle={t("subtitle")} />

        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,170px),1fr))] justify-items-center gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))] lg:grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] lg:gap-4">
          {featured.map(({ entry, count }) => (
            <li key={entry.id} className="w-full max-w-[220px] xs:max-w-[230px]">
              <CategoryCard name={categoryName(entry, locale)} href={categoryHref(entry.slug)} imageUrl={buildCategoryImageUrl(env.NEXT_PUBLIC_SUPABASE_URL, entry.image_path)} productCountLabel={cardsT("productCount", { count })} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
