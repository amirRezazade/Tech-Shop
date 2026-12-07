"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FacebookLogo, LinkSimple, ShareNetwork, TelegramLogo, XLogo } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const actionClass = cn(
  "grid size-9 place-items-center rounded-full border border-border bg-surface text-text-secondary transition-colors hover:border-primary hover:text-primary-text",
  focusRing,
);

/**
 * کارت اشتراک‌گذاری مقاله.
 *
 * نشانی صفحه هنگام کلیک از window خوانده می‌شود تا در SSR اختلاف hydration
 * پیش نیاید. کپی لینک از Clipboard API استفاده می‌کند و نتیجه را با توست
 * اعلام می‌کند.
 */
export function ShareArticle({ title }: { title: string }) {
  const t = useTranslations("article");

  const openShare = (build: (url: string) => string) => {
    const pageUrl = window.location.href;
    window.open(build(pageUrl), "_blank", "noopener,noreferrer");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("shareCopied"));
    } catch {
      toast.error(t("shareCopyFailed"));
    }
  };

  return (
    <section aria-label={t("shareTitle")} className="flex items-center md:items-start flex-wrap md:flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <ShareNetwork className="size-5 shrink-0 text-primary" weight="bold" aria-hidden />
        {t("shareTitle")}
      </h2>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-label={t("shareOnX")}
          title={t("shareOnX")}
          onClick={() =>
            openShare(
              (pageUrl) =>
                `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(pageUrl)}`,
            )
          }
          className={actionClass}
        >
          <XLogo className="size-4" weight="bold" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={t("shareOnFacebook")}
          title={t("shareOnFacebook")}
          onClick={() =>
            openShare((pageUrl) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`)
          }
          className={actionClass}
        >
          <FacebookLogo className="size-4" weight="fill" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={t("shareOnTelegram")}
          title={t("shareOnTelegram")}
          onClick={() =>
            openShare(
              (pageUrl) =>
                `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(title)}`,
            )
          }
          className={actionClass}
        >
          <TelegramLogo className="size-4" weight="fill" aria-hidden />
        </button>
        <button type="button" aria-label={t("copyLink")} title={t("copyLink")} onClick={copyLink} className={actionClass}>
          <LinkSimple className="size-4" weight="bold" aria-hidden />
        </button>
      </div>
    </section>
  );
}
