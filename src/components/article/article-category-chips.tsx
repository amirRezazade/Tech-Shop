"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ArticleCategoryFacet } from "@/server/dal/articles-page";

export interface ArticleCategoryChipsProps {
  categories: ArticleCategoryFacet[];
  selected: string[];
  disabled?: boolean;
  onToggle: (slug: string) => void;
}

/**
 * اسلایدر چیپ‌های دسته‌بندی زیر lg.
 * چیدمان همان لیبل‌های چک‌باکس است (input با sr-only)؛ حرکت در حالت لمسی با
 * سوایپ و با ماوس/کیبورد از دکمه‌های کناری انجام می‌شود، چون اسکرول‌بار عمداً
 * پنهان است. دکمه‌ها فقط وقتی محتوا از عرض بیرون بزند ظاهر می‌شوند.
 */
export function ArticleCategoryChips({ categories, selected, disabled = false, onToggle }: ArticleCategoryChipsProps) {
  const t = useTranslations("article.list");
  const locale = useLocale();
  const rtl = locale === "fa";

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  // RTL: scrollLeft در کرومیوم منفی است؛ فاصله از شروع با قدر مطلق سنجیده می‌شود.
  const update = useCallback(() => {
    const element = scrollerRef.current;
    if (!element) return;
    const max = element.scrollWidth - element.clientWidth;
    const pos = Math.abs(element.scrollLeft);
    setCanPrev(pos > 4);
    setCanNext(pos < max - 4);
  }, []);

  useEffect(() => {
    update();
    const element = scrollerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [update, categories.length]);

  const scroll = (direction: 1 | -1) => {
    const element = scrollerRef.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: "smooth" });
  };

  if (categories.length === 0) return null;

  return (
    <div className={cn("mt-3 flex min-w-0 items-center gap-1.5 lg:hidden", rtl && "flex-row-reverse")}>
     

      {/* contain:paint جلوی نشتِ سرریزِ اعمال‌نشدهٔ اسکرولر RTL به اسکرول افقیِ کل صفحه را می‌گیرد */}
      <div ref={scrollerRef} onScroll={update} className="hide-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto [contain:paint]">
        {categories.map((category) => {
          const active = selected.includes(category.slug);
          return (
            <label
              key={category.slug}
              className={cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary/40",
                active ? "border-primary bg-primary text-white" : "border-border bg-surface text-foreground hover:border-border-strong",
                disabled && "pointer-events-none opacity-60",
              )}
            >
              <input type="checkbox" className="sr-only" checked={active} onChange={() => onToggle(category.slug)} disabled={disabled} />
              <span className="whitespace-nowrap">{category.name}</span>
              <span dir="ltr" className={cn("tabular-nums text-[11px] font-normal", active ? "text-white/85" : "text-text-muted")}>
                ({formatNumber(category.count, locale)})
              </span>
            </label>
          );
        })}
      </div>

     
    </div>
  );
}
