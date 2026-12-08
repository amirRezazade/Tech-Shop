import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NextTopLoader from "nextjs-toploader";
import { routing } from "@/i18n/routing";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeScript } from "@/components/theme/theme-script";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { AppToaster } from "@/components/notifications/app-toaster";
import { env } from "@/lib/env";
import "../globals.css";

/**
 * فونت‌های لوکال در globals.css با @font-face تعریف شده‌اند:
 *  - public/fonts/inter/Inter-Variable.woff2  → لاتین
 *  - public/fonts/peyda/Peyda-Variable.woff2  → فارسی/عربی
 * اگر فایلی موجود نباشد، برنامه با فونت fallback بالا می‌آید و بعد از افزودن فایل،
 * بدون تغییر کد و بدون ری‌استارت، از همان مسیر لود می‌شود.
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "common" });
  const brand = t("appName");

  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: {
      default: `${brand} — ${t("tagline")}`,
      template: `%s | ${brand}`,
    },
    description:
      "خرید آنلاین محصولات تکنولوژی و لایف‌استایل با ضمانت اصالت، بهترین قیمت و ارسال سریع.",
  };
}

/** به Next می‌گوید کدام localeها را pre-render کند */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // اگر کسی /de/... برود، 404 بده
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // ضروری برای رندر استاتیک با next-intl
  setRequestLocale(locale);

  const isRtl = locale === "fa";

  return (
    <html
      lang={locale}
      dir={isRtl ? "rtl" : "ltr"}
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        {/* پیش از اولین paint تم ذخیره‌شده را روی <html> اعمال می‌کند */}
        <ThemeScript />
      </head>
      <body
        className={`flex min-h-full flex-col bg-background text-foreground pb-[calc(4rem+env(safe-area-inset-bottom))] xs:pb-0 ${
          isRtl ? "font-fa" : "font-sans"
        }`}
      >
        <NextTopLoader
          color="#ff7a00"
          height={3}
          showSpinner={false}
          crawlSpeed={200}
          speed={200}
          shadow="0 0 10px #ff7a00, 0 0 5px #ff7a00"
        />
        <ThemeProvider>
          <NextIntlClientProvider>
            <AppToaster />
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
            <MobileBottomNav />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
