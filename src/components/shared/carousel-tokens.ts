/**
 * اندازه‌های مشترک اسلایدرها.
 *
 * این فایل عمداً Client Component نیست تا هم سرور و هم کلاینت بتوانند مقادیر را
 * مستقیم بخوانند؛ داده‌های `"use client"` روی سرور فقط یک ارجاع ماژول هستند و
 * مقدار ثابت از آن‌ها قابل استفاده نیست.
 */
export const CAROUSEL_SLIDE_CLASS = {
  product: "shrink-0 grow-0 min-w-[190px] xs:min-w-[220px] basis-[62%] xs:basis-[38%] sm:basis-[34%] md:basis-[25%] lg:basis-[20%] xl:basis-[17%] p-1",
  brand: "shrink-0 grow-0 basis-[30%] xs:basis-[22%] sm:basis-[16%] md:basis-[13%] lg:basis-[11%] xl:basis-[10%]",
  article: "shrink-0 grow-0 min-w-[230px] lg:min-w-[290px] max-w-[350px]  basis-[60%] xs:basis-[50%] sm:basis-[40%] md:basis-[32%] lg:basis-[25%] xl:basis-[20%] p-1",
} as const;

export const CAROUSEL_IMAGE_SIZES = {
  product: "(max-width: 480px) 62vw, (max-width: 640px) 38vw, (max-width: 768px) 34vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 17vw",
  brand: "(max-width: 480px) 30vw, (max-width: 640px) 22vw, (max-width: 768px) 16vw, (max-width: 1024px) 13vw, (max-width: 1280px) 11vw, 10vw",
  article: "(max-width: 480px) 62vw, (max-width: 640px) 38vw, (max-width: 768px) 34vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 17vw",
} as const;
