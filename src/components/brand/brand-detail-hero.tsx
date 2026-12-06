import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowSquareOut, Package } from "@phosphor-icons/react/dist/ssr";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { HomeGlyph } from "@/components/shared/home-glyph";
import { PageHero } from "@/components/shared/page-hero";
import { buildBrandLogoUrl } from "@/lib/brands/paths";
import { env } from "@/lib/env";
import type { BrandHero } from "@/server/dal/brand-page";

/** ورودی DB ممکن است هر پروتکلی داشته باشد؛ فقط http(s) به لینک تبدیل می‌شود. */
function safeWebsiteUrl(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * هدر صفحهٔ برند: همان هیروی مشترک صفحات با لوگو، نام، توضیح، لینک وب‌سایت و
 * تعداد محصولات. تصویر پس‌زمینه عمومی است چون RPC برند تصویر هدر ندارد.
 */
export async function BrandDetailHero({ brand, total, dir }: { brand: BrandHero; total: number; dir: "rtl" | "ltr" }) {
  const t = await getTranslations("brand.page");
  const tDetail = await getTranslations("category.detail");
  const logoUrl = buildBrandLogoUrl(env.NEXT_PUBLIC_SUPABASE_URL, brand.logo_path);
  const websiteUrl = safeWebsiteUrl(brand.website_url);

  return (
    <PageHero
      dir={dir}
      titleId="brand-detail-hero-title"
      imageSrc="/heroImages/brands-hero.png"
      title={brand.name}
      subtitle={brand.description ?? undefined}
      breadcrumb={
        <Breadcrumb
          label={t("breadcrumb")}
          tone="onImage"
          size="xs"
          items={[
            { label: t("home"), href: "/", icon: <HomeGlyph />, iconOnly: true },
            { label: brand.name },
          ]}
        />
      }
      meta={
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          {logoUrl && (
            <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-2 shadow-sm">
              <Image src={logoUrl} alt={brand.name} fill sizes="56px" className="object-contain" />
            </span>
          )}
          <span className="inline-flex w-fit items-center gap-2 rounded-full text-xs font-semibold text-white sm:text-sm md:text-foreground">
            <Package className="size-5 shrink-0" weight="light" aria-hidden />
            {tDetail("productCount", { count: total })}
          </span>
          {websiteUrl && (
            <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/40 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:text-sm md:border-border md:text-primary-text md:hover:bg-primary-soft/40">
              {t("website")}
              <ArrowSquareOut className="size-4 shrink-0" aria-hidden />
            </a>
          )}
        </div>
      }
    />
  );
}
