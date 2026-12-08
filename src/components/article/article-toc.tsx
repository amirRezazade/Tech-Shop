"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { ListBullets } from "@phosphor-icons/react/dist/ssr";
import type { ArticleHeading } from "@/lib/articles/toc";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

/** فاصلهٔ خط تشخیص از بالای صفحه؛ کمی پایین‌تر از هدر چسبان. */
const ACTIVATION_OFFSET = 120;

/**
 * فهرست مطالب مقاله.
 *
 * کلیک روی هر آیتم با اسکرول نرم به همان تیتر می‌رسد (offset از scroll-mt-24
 * خود تیتر می‌آید) و hash را بدون ناوبری Next به‌روز می‌کند. با اسکرول، آخرین
 * تیتری که از خط تشخیص رد شده فعال می‌شود.
 */
export function ArticleToc({ headings , className }: { headings: ArticleHeading[] , className:any }) {
  const t = useTranslations("article");
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (headings.length === 0) return;

    let frame = 0;

    const updateActive = () => {
      frame = 0;
      const doc = document.documentElement;
      // انتهای صفحه: کوتاه‌ترین بخش آخر هرگز به خط تشخیص نمی‌رسد.
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
        setActiveId(headings[headings.length - 1].id);
        return;
      }

      let current: string | null = null;
      for (const heading of headings) {
        const el = document.getElementById(heading.id);
        if (el && el.getBoundingClientRect().top <= ACTIVATION_OFFSET) current = heading.id;
      }
      setActiveId(current);
    };

    // هر فریم اسکرول حداقل یک بار محاسبه؛ setState با مقدار یکسان ری‌رندر نمی‌سازد.
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateActive);
    window.addEventListener("hashchange", updateActive);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateActive);
      window.removeEventListener("hashchange", updateActive);
    };
  }, [headings]);

  if (headings.length === 0) return null;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    setActiveId(id);
  };

  return (
    <nav aria-label={t("tocTitle")} className={`rounded-2xl border border-border bg-surface p-4 ${className}`}>
      <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <ListBullets className="size-5 shrink-0 text-primary" weight="bold" aria-hidden />
        {t("tocTitle")}
      </h2>
      <ul className="mt-3 space-y-2.5">
        {headings.map((heading) => {
          const isActive = heading.id === activeId;
          return (
            <li key={heading.id} className={cn(heading.level === 3 && "ms-4")}>
              <a
                href={`#${heading.id}`}
                onClick={(event) => handleClick(event, heading.id)}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "group flex items-start gap-2 text-sm leading-6 transition-colors",
                  isActive ? "font-semibold text-primary-text" : "text-text-secondary hover:text-primary-text",
                  focusRing,
                )}
              >
                <span
                  className={cn(
                    "mt-2 size-1.5 shrink-0 rounded-full transition-colors",
                    isActive ? "bg-primary" : "bg-primary/40",
                  )}
                  aria-hidden
                />
                <span className="min-w-0">{heading.title}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
