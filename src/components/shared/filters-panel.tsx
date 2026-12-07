"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Funnel, X } from "@phosphor-icons/react/dist/ssr";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useFilterUi } from "./filter-ui";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

export interface FiltersPanelProps {
  /** باید با aria-controls دکمهٔ فیلتر یکی باشد. */
  id: string;
  title: string;
  closeLabel: string;
  clearAllLabel: string;
  clearHref: string;
  count: number;
  /** برای دسترسی به close بعد از هر انتخاب در محتوای فیلتر. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

/**
 * پنل فیلتر مشترک همهٔ صفحات فهرست.
 *
 * دسکتاپ همین `aside` را به‌صورت sticky نشان می‌دهد و موبایل همان عنصر را از
 * کناره باز می‌کند؛ محتوای فیلترها فقط یک‌بار و از بیرون می‌آید. باز/بسته
 * بودن از context مشترک با دکمهٔ نوار ابزار می‌آید.
 */
export function FiltersPanel({ id, title, closeLabel, clearAllLabel, clearHref, count, children }: FiltersPanelProps) {
  const router = useRouter();
  const { open, setOpen, isPending, runTransition } = useFilterUi();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  /** انیمیشن خروج در جریان است؛ پنل تا پایان آن در DOM می‌ماند. */
  const [closing, setClosing] = useState(false);

  const finishClose = useCallback(() => {
    setClosing(false);
    setOpen(false);
  }, [setOpen]);

  /**
   * شروع بستن: موبایل اول انیمیشن خروج را اجرا می‌کند و پایانش در
   * onAnimationEnd به finishClose می‌رسد. دسکتاپ و حالت reduced-motion
   * (که انیمیشنی ندارند) بلافاصله بسته می‌شوند.
   */
  const close = useCallback(() => {
    if (!open || closing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    if (reduced || desktop) {
      finishClose();
      return;
    }
    setClosing(true);
  }, [open, closing, finishClose]);

  // اگر کاربر هنگام باز بودن پنل عرض را به دسکتاپ تغییر دهد، پنل موبایل بسته
  // می‌شود تا قفل اسکرول بدن و همان aside ثابت دسکتاپ دیده شود.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (desktop.matches) {
        setClosing(false);
        setOpen(false);
      }
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, [setOpen]);

  // Escape جدا از تلهٔ فوکوس مدیریت می‌شود تا شروع انیمیشن خروج به بازسازی
  // اثر قفل اسکرول/فوکوس منجر نشود.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      // preventScroll: بازگرداندن فوکوس نباید صفحه را به دکمهٔ فیلتر بکشد.
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      {open && (
        <button type="button" aria-label={closeLabel} onClick={close} disabled={closing} data-closing={closing || undefined} className="menu-backdrop fixed inset-0 z-41 h-full w-full cursor-default bg-black/50 lg:hidden" />
      )}

      <aside
        id={id}
        ref={panelRef}
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        aria-labelledby={titleId}
        data-closing={closing || undefined}
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget && event.animationName.startsWith("techshop-drawer-out")) {
            finishClose();
          }
        }}
        className={cn("w-auto lg:sticky lg:top-24 lg:block", open ? "menu-panel fixed inset-y-0 start-0 z-50 flex lg:inset-auto" : "hidden")}
      >
        <div className={cn("flex h-full min-h-0 flex-col bg-surface", open && "w-[min(250px,70vw)] shadow-xl lg:w-auto", "lg:h-auto lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:rounded-2xl lg:border lg:border-border lg:p-4 lg:shadow-none")}>
          <div className={cn("flex items-center justify-between gap-3", open ? "border-b border-border px-4 py-3 lg:border-b-0 lg:px-0 lg:py-0" : "mb-5", open && "lg:mb-5")}>
            <h2 id={titleId} className="flex min-w-0 items-center gap-2 text-base font-bold text-foreground">
              <Funnel className="size-5 shrink-0 text-primary-text" aria-hidden />
              <span className="truncate">{title}</span>
            </h2>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={count === 0 || isPending}
                onClick={() => {
                  close();
                  runTransition(() => router.replace(clearHref, { scroll: false }));
                }}
                className={cn("hidden rounded-md px-1.5 py-1 text-xs font-semibold text-primary-hover transition-colors lg:inline-block disabled:cursor-not-allowed disabled:opacity-50", focusRing)}
              >
                {clearAllLabel}
              </button>
              <button ref={closeRef} type="button" onClick={close} aria-label={closeLabel} className={cn("inline-flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-secondary hover:text-foreground lg:hidden", focusRing)}>
                <X className="size-5" aria-hidden />
              </button>
            </div>
          </div>

          <div className={cn(open && "min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:overflow-visible lg:px-0 lg:py-0")}>{typeof children === "function" ? children(close) : children}</div>
        </div>
      </aside>
    </>
  );
}
