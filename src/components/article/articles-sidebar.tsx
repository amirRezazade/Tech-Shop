"use client";

import { useId, type FormEvent } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { CheckOption, FilterTitle } from "@/components/shared/filter-controls";
import { useFilterUi } from "@/components/shared/filter-ui";
import { activeArticleFilterCount, buildArticlesHref, clearArticleFilters, withCategory, withSearch, type ArticlesListingParams } from "@/lib/articles-page/params";
import { ArticleCategoryChips } from "./article-category-chips";
import type { ArticleCategoryFacet } from "@/server/dal/articles-page";

/**
 * ستون کناری فهرست مقاله‌ها: جستجو و فیلتر دسته‌بندی.
 * دسته‌ها از سرور می‌آیند (همراه تعداد مقالهٔ هر دسته) و هر انتخاب فقط URL را
 * عوض می‌کند؛ صفحه به ۱ برمی‌گردد و ناوبری داخل transition مشترک است تا لیست
 * کم‌رنگ شود و صفحه نپرد. زیر lg همان لیبل‌های چک‌باکس در قالب اسلایدر
 * چیپی (با دکمه‌های فلش) نمایش داده می‌شوند و چیپ فعال نارنجی با متن سفید است.
 */
export function ArticlesSidebar({ params, categories }: { params: ArticlesListingParams; categories: ArticleCategoryFacet[] }) {
  const t = useTranslations("article.list");
  const router = useRouter();
  const { isPending, runTransition } = useFilterUi();

  const inputId = useId();

  const navigate = (next: ArticlesListingParams) => {
    const href = buildArticlesHref(next);
    if (href === buildArticlesHref(params)) return;
    runTransition(() => router.replace(href, { scroll: false }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = new FormData(event.currentTarget).get("q");
    navigate(withSearch(params, typeof raw === "string" ? raw : ""));
  };

  const activeCount = activeArticleFilterCount(params.filters);

  return (
    <aside className="flex h-fit min-w-0 flex-col gap-3 self-start lg:sticky lg:top-24">
      <form role="search" aria-label={t("searchLabel")} onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-2">
        <label htmlFor={inputId} className="sr-only">
          {t("searchLabel")}
        </label>
        <div className="flex items-stretch overflow-hidden rounded-xl border border-border bg-surface focus-within:ring ring-primary">
          <input key={params.filters.q} id={inputId} name="q" type="search" dir="auto" defaultValue={params.filters.q} placeholder={t("searchPlaceholder")} className="reset-input h-10 w-full px-3 text-sm text-foreground outline-none placeholder:text-text-muted transition-colors focus:border-primary/60 [&::-webkit-search-cancel-button]:appearance-none" />
          <button type="submit" aria-label={t("searchSubmit")} disabled={isPending} className="inline-flex items-center justify-center bg-primary px-3 text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
            <MagnifyingGlass className="size-4" aria-hidden />
          </button>
        </div>
      </form>
      <div className="min-w-0 rounded-2xl border border-border bg-surface p-4">
        <section aria-labelledby="articles-filter-categories">
          <div className="flex items-center justify-between gap-3">
            <FilterTitle id="articles-filter-categories">{t("categoriesTitle")}</FilterTitle>
            {activeCount > 0 && (
              <button type="button" disabled={isPending} onClick={() => navigate(clearArticleFilters(params))} className="shrink-0 text-xs font-semibold text-primary-hover transition-colors hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                {t("clearFilters")}
              </button>
            )}
          </div>
          <ArticleCategoryChips categories={categories} selected={params.filters.categories} disabled={isPending} onToggle={(slug) => navigate(withCategory(params, slug))} />
          <div className="mt-3 hidden flex-col gap-2.5 lg:flex">{categories.length === 0 ? <p className="text-sm text-text-muted">{t("noCategories")}</p> : categories.map((category) => <CheckOption key={category.slug} label={category.name} count={category.count} checked={params.filters.categories.includes(category.slug)} disabled={isPending} onChange={() => navigate(withCategory(params, category.slug))} />)}</div>
        </section>
      </div>
    </aside>
  );
}
