"use client";

import { useTranslations } from "next-intl";
import { BrandTile } from "@/components/shared/brand-tile";
import { Carousel } from "@/components/shared/carousel";
import { CAROUSEL_SLIDE_CLASS } from "@/components/shared/carousel-tokens";
import { SectionHeader } from "./section-header";

/**
 * اسلایدر برندها: همان اسلایدر مشترک، بدون فلش و با چرخش حلقهای.
 * برندهای بدون لوگو قبل از رسیدن به اینجا حذف میشوند.
 */
export interface BrandSlide {
  id: string;
  slug: string;
  /** فقط برای alt تصویر؛ در این اسلایدر متنی نمایش داده نمیشود. */
  name: string;
  logoUrl: string;
}

export function BrandsSlider({ brands, dir }: { brands: BrandSlide[]; dir: "rtl" | "ltr" }) {
  const t = useTranslations("home.brands");
  const total = brands.length;
  if (total === 0) return null;

  return (
    <div dir={dir} className="min-w-0">
      <SectionHeader title={t("title")} subtitle={t("subtitle")} />
      <Carousel
        dir={dir}
        label={t("carouselLabel")}
        hint={t("keyboardHint")}
        loop
        slideClassName={CAROUSEL_SLIDE_CLASS.brand}
        slides={brands.map((brand, index) => ({
          key: brand.id,
          label: t("slideLabel", { index: index + 1, total }),
          content: <BrandTile slug={brand.slug} name={brand.name} logoUrl={brand.logoUrl} />,
        }))}
      />
    </div>
  );
}
