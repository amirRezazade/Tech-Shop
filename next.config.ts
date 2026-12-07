import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// مسیر صریح فایل پیکربندی i18n — next-intl از اینجا messages و locale را می‌خواند
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * دامنهٔ Storage سوپابیس برای بهینه‌سازی تصاویر.
 *
 * بدون remotePatterns، Next اجازهٔ عبور تصاویر ریموت از /_next/image را نمی‌دهد و
 * همهٔ تصاویر محصولات مجبور بودند با unoptimized (فایل خام و بدون srcset) سرو شوند.
 * فقط مسیر عمومی باکت مجاز است تا از بهینه‌سازی آدرس‌های دلخواه جلوگیری شود.
 */
let supabaseImageHost: string | null = null;
try {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  supabaseImageHost = supabaseUrl ? new URL(supabaseUrl).hostname : null;
} catch {
  supabaseImageHost = null;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    /**
     * کش سمت مرورگر (router cache): سقف استفاده از صفحهٔ دیده‌شده بدون چک سرور؛
     * پیش‌فرض dynamic صفر است و هر ناوبری به سرور می‌رود. ۳۰ ثانیه تعادل بین
     * سرعت ناوبری و تازگی قیمت/موجودی است.
     */
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
  },
  cacheLife: {
    /**
     * TTLها فقط «بیمه» هستند؛ پاک‌سازی واقعی با تگ‌ها از POST /api/revalidate
     * انجام می‌شود. مقادیر طوری تنظیم شده‌اند که حتی اگر webhook دیتابیس قطع
     * باشد، قیمت/موجودی بیشتر از ۱ ساعت کهنه نماند.
     *  - storefront: کاتالوگ، دسته‌ها، برندها، بنرها و محصولات
     *  - content:    مقالات (حداکثر ۶ ساعت)
     *  - daily:      پرفروش‌ها (حداکثر ۱ روز)
     */
    storefront: {
      stale: 5 * MINUTE,
      revalidate: HOUR,
      expire: HOUR,
    },
    content: {
      stale: 5 * MINUTE,
      revalidate: 6 * HOUR,
      expire: 6 * HOUR,
    },
    daily: {
      stale: 5 * MINUTE,
      revalidate: DAY,
      expire: DAY,
    },
  },
  images: {
    // quality={95} در کارت‌ها فقط وقتی مجاز است که در این لیست باشد؛
    // در غیر این صورت Next به سکوت کیفیت پیشفرض ۷۵ برمیگردد.
    qualities: [75, 95],
    remotePatterns: supabaseImageHost
      ? [
          {
            protocol: "https",
            hostname: supabaseImageHost,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
