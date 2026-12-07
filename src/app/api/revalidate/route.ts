import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

/**
 * POST /api/revalidate
 *
 * webhook داخلی برای پاک‌سازی فوری کش تگ‌دار. دیتابیس (trigger/RPC) بعد از
 * تغییر محصول/دسته/برند/بنر/مقاله، تگ‌های مرتبط را با هدر x-revalidate-secret
 * به این مسیر می‌فرستد.
 *
 * - اگر REVALIDATE_SECRET تنظیم نشده باشد یا هدر مطابق نباشد → 401 و بدون هیچ عملی
 *   (fail closed؛ مقدار هرگز در کد یا کلاینت نیست)
 * - مقایسهٔ secret با timingSafeEqual انجام می‌شود تا نشت از طریق زمان پاسخ رخ ندهد
 * - هر تگ با `{ expire: 0 }` باطل می‌شود: درخواست بعدی نسخهٔ کهنه تحویل نمی‌گیرد
 *   و تا ساخت نسخهٔ تازه بلاک می‌شود (مناسب قیمت و موجودی)
 */

const tagSchema = z.string().regex(/^[A-Za-z0-9:_-]{1,256}$/);

const bodySchema = z.object({
  tags: z.array(tagSchema).min(1).max(100),
});

function secretsMatch(expected: string, provided: string): boolean {
  const left = new TextEncoder().encode(expected);
  const right = new TextEncoder().encode(provided);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = request.headers.get("x-revalidate-secret") ?? "";

  if (!secret || provided.length === 0 || !secretsMatch(secret, provided)) {
    return NextResponse.json({ status: "unauthorized" }, { status: 401, headers: noStore });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ status: "invalid", message: "Invalid JSON body" }, { status: 400, headers: noStore });
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ status: "invalid", message: "Expected { tags: string[] }" }, { status: 400, headers: noStore });
  }

  const tags = [...new Set(parsed.data.tags)];
  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({ status: "ok", revalidated: tags.length }, { headers: noStore });
}
