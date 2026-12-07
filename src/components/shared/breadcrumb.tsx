import { Fragment, type ReactNode } from "react";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * یک خانهٔ مسیر ناوبری. آخرین خانهٔ آرایه به‌صورت صفحهٔ جاری (aria-current) و
 * بدون لینک رندر می‌شود، پس لازم نیست صفحه‌ها این را دستی مشخص کنند.
 */
export interface BreadcrumbItem {
  label: string;
  /** برای صفحهٔ جاری لازم نیست؛ اگر نباشد متن ساده رندر می‌شود. */
  href?: string;
  /** آیکون اختیاری قبل از متن (باید aria-hidden باشد). */
  icon?: ReactNode;
  /** فقط آیکون نمایش داده میشود؛ متن برای خوانندهٔ صفحه باقی میماند (مثل خانه). */
  iconOnly?: boolean;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  /** برچسب nav؛ از ترجمه می‌آید و مستقیماً روی aria-label می‌نشیند. */
  label: string;
  /** «default» برای پس‌زمینهٔ روشن، «onImage» وقتی روی تصویر/پردهٔ تیره است. */
  tone?: "default" | "onImage";
  /** اندازهٔ متن؛ در هیرو معمولاً xs و در صفحات داخلی sm. */
  size?: "xs" | "sm";
  className?: string;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const toneClasses = {
  default: {
    list: "text-text-muted",
    link: "hover:text-primary-text",
    current: "font-semibold text-foreground",
  },
  onImage: {
    list: "text-white md:text-foreground",
    link: "hover:text-primary",
    current: "text-white md:text-foreground",
  },
} as const;

const sizeClasses = {
  xs: "text-xs sm:text-sm",
  sm: "text-sm",
} as const;

/**
 * مسیر ناوبری مشترک همهٔ صفحات.
 * فقط ساختار و استایل را می‌دهد؛ متن‌ها و لینک‌ها از بیرون می‌آیند تا با
 * ترجمهٔ هر بخش و مسیرهای همان صفحه سازگار باشد.
 */
export function Breadcrumb({
  items,
  label,
  tone = "default",
  size = "sm",
  className,
}: BreadcrumbProps) {
  if (items.length === 0) return null;

  const toneStyle = toneClasses[tone];
  const lastIndex = items.length - 1;

  return (
    <nav aria-label={label} className={className}>
      <ol
        className={cn(
          "hide-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap",
          sizeClasses[size],
          toneStyle.list,
        )}
      >
        {items.map((item, index) => {
          const isCurrent = index === lastIndex;
          const content = (
            <>
              {item.icon}
              {item.iconOnly ? <span className="sr-only">{item.label}</span> : item.label}
            </>
          );

          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 && (
                <li aria-hidden className="inline-flex shrink-0 items-center">
                  <CaretRight className="size-4 shrink-0 rtl:rotate-180" />
                </li>
              )}
              <li
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5",
                  isCurrent && toneStyle.current,
                )}
              >
                {isCurrent || !item.href ? (
                  <span className="inline-flex items-center gap-1.5">
                    {content}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded transition-colors",
                      focusRing,
                      toneStyle.link,
                    )}
                  >
                    {content}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
