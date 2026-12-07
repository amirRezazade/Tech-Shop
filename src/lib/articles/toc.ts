/**
 * استخراج سرفصل‌های بدنهٔ مارک‌داون برای «فهرست مطالب».
 * فقط سرفصل‌های `##` و `###` خوانده می‌شوند و شناسهٔ لنگر با همان قاعده‌ای
 * ساخته می‌شود که هنگام رندر سرفصل‌ها در `ArticleBody` استفاده می‌شود تا
 * لینک‌های فهرست حتماً به همان تیتر برسند.
 */

export interface ArticleHeading {
  id: string;
  title: string;
  level: 2 | 3;
}

const HEADING_PATTERN = /^(#{2,3})\s+(.+?)\s*#*\s*$/;

/** نشانه‌های سادهٔ اینلاین مارک‌داون از متن تیتر حذف می‌شوند. */
function stripInlineMarkers(text: string): string {
  return text.replace(/[*_~`[\]]/g, "").trim();
}

/** شناسهٔ لنگر سازگار با فارسی/انگلیسی؛ حداکثر ۶۴ نویسه. */
export function slugifyHeading(text: string): string {
  const slug = stripInlineMarkers(text)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return slug || "section";
}

export function extractArticleHeadings(markdown: string): ArticleHeading[] {
  const seen = new Map<string, number>();
  const headings: ArticleHeading[] = [];

  for (const line of markdown.split(/\r?\n/)) {
    const match = HEADING_PATTERN.exec(line.trim());
    if (!match) continue;

    const title = stripInlineMarkers(match[2]);
    if (!title) continue;

    const base = slugifyHeading(title);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);

    headings.push({
      id: count === 1 ? base : `${base}-${count}`,
      title,
      level: match[1].length as 2 | 3,
    });
  }

  return headings;
}
