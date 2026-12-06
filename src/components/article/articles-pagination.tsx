"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Pagination } from "@/components/shared/pagination";
import { useFilterUi } from "@/components/shared/filter-ui";
import { buildArticlesHref, withPage, type ArticlesListingParams } from "@/lib/articles-page/params";

/**
 * آداپتر صفحه‌بندی فهرست مقاله‌ها: پارامترهای جستجو/دسته/ترتیب را در لینک
 * حفظ می‌کند، ناوبری را داخل transition مشترک می‌برد و صفحه را به بالای لیست
 * مقاله‌ها اسکرول می‌کند.
 */
export function ArticlesPagination({ params, totalPages }: { params: ArticlesListingParams; totalPages: number }) {
  const t = useTranslations("article.list");
  const router = useRouter();
  const { isPending, runTransition } = useFilterUi();

  return (
    <Pagination
      page={params.page}
      totalPages={totalPages}
      hrefForPage={(page) => buildArticlesHref(withPage(params, page))}
      labels={{
        navigation: t("pagination"),
        previous: t("previous"),
        next: t("next"),
        pageOf: (page, total) => t("pageOf", { page, total }),
      }}
      isPending={isPending}
      scrollTargetId="articles-list"
      onNavigate={(href) => runTransition(() => router.replace(href, { scroll: false }))}
      className="mt-auto pt-8"
    />
  );
}
