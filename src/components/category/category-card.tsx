import Image from "next/image";
import { ArrowRight, SquaresFour } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";

const DEFAULT_IMAGE_SIZES = "(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 33vw";

export interface CategoryCardProps {
  name: string;
  href: string;
  imageUrl: string | null;
  /** متن آمادهٔ ترجمه‌شده؛ null یعنی تعداد محصول در دسترس نیست و خط دوم حذف می‌شود. */
  productCountLabel: string | null;
  /** شعار کوتاه دسته؛ فقط در صفحهٔ سر‌دسته استفاده می‌شود. */
  tagline?: string | null;
  imageSizes?: string;
}

/**
 * کارت دسته‌بندی با نسبت ۳:۲.
 * تصویر در بخش بالا و نوار پایین شامل نام، تعداد محصول و فلش دایره‌ای نارنجی است.
 * کل کارت یک لینک است تا هم با موس و هم با کیبورد قابل انتخاب باشد.
 */
export function CategoryCard({ name, href, imageUrl, productCountLabel, tagline, imageSizes = DEFAULT_IMAGE_SIZES }: CategoryCardProps) {
  return (
    <Link href={href} prefetch={false} className="group flex aspect-square  w-full p-0.5 flex-col overflow-hidden rounded-2xl border border-border  bg-[url(/promo/category-cart-bg.webp)] bg-cover">
      <div className="relative min-h-0 flex-1 overflow-hidden  ">
        {imageUrl ? (
          <Image src={imageUrl} alt="" fill sizes={imageSizes} className="object-contain p-3 sm:p-4 lg:p-5" />
        ) : (
          <span className="flex h-full items-center justify-center text-border-strong">
            <SquaresFour className="size-10" weight="fill" aria-hidden />
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between rounded-2xl gap-3 border-t border-border/70 px-3 py-1 lg:py-2 sm:px-4  bg-surface-secondary/95 backdrop-blur-lg">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">{name}</h3>
          {tagline && <p className="mt-0.5 line-clamp-1 text-[10px] leading-4 text-text-secondary sm:text-[11px]">{tagline}</p>}
          {productCountLabel && <p className=" mt-0.5 truncate text-[11px] text-text-muted sm:text-xs">{productCountLabel}</p>}
        </div>

        <span aria-hidden className="hidden xs:flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-transform duration-200 group-hover:-rotate-45 rtl:group-hover:rotate-45 sm:size-6">
          <ArrowRight className="size-2.5 rtl:-scale-x-100 sm:size-4" weight="bold" />
        </span>
      </div>
    </Link>
  );
}
