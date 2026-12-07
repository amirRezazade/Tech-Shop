import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Lightbulb } from "@phosphor-icons/react/dist/ssr";
import { slugifyHeading } from "@/lib/articles/toc";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

/** متن سادهٔ فرزندان یک گره (مثلاً تیتری که شامل strong یا code است) برای ساخت لنگر. */
function toPlainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(toPlainText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return toPlainText(node.props.children);
  return "";
}

/**
 * بدنهٔ مقاله از مارک‌داون.
 *
 * شناسهٔ تیترها با همان قاعدهٔ `extractArticleHeadings` ساخته می‌شود تا لینک‌های
 * فهرست مطالب دقیقاً به همان تیتر برسند. blockquote به‌صورت کادر نکته با آیکون
 * لامپ رندر می‌شود و لینک‌های بیرونی در تب جدید باز می‌شوند. HTML خام رندر
 * نمی‌شود (بدون rehype-raw) و URLها با فیلتر پیش‌فرض react-markdown امن می‌مانند.
 */
export function ArticleBody({ content }: { content: string }) {
  const headingIds = new Map<string, number>();

  const headingId = (text: string) => {
    const base = slugifyHeading(text);
    const count = (headingIds.get(base) ?? 0) + 1;
    headingIds.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };

  const components: Components = {
    h2: ({ children }) => (
      <h2
        id={headingId(toPlainText(children))}
        className="mt-5 scroll-mt-24 border-s-[4px] border-primary  ps-3 text-lg font-extrabold leading-4 text-foreground first:mt-0 sm:text-xl sm:leading-5"
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3
        id={headingId(toPlainText(children))}
        className="mt-48 scroll-mt-24 border-s-2 border-primary/70 ps-3 text-base font-bold text-foreground first:mt-0 sm:text-lg"
      >
        {children}
      </h3>
    ),
    p: ({ children }) => (
      <p className="mt-2 text-sm leading-5 text-text-secondary first:mt-0 sm:text-base sm:leading-6">{children}</p>
    ),
    ul: ({ children }) => (
      <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-5 text-text-secondary marker:text-primary first:mt-0 sm:text-base sm:leading-6">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-5 text-text-secondary marker:font-semibold marker:text-primary-text first:mt-0 sm:text-base sm:leading-6">
        {children}
      </ol>
    ),
    a: ({ href, children }) => (
      <a
        href={href}
        className={cn(
          "font-semibold text-primary-text underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary-hover hover:decoration-primary",
          focusRing,
        )}
        {...(href?.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      >
        {children}
      </a>
    ),
    strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
    blockquote: ({ children }) => (
      <blockquote className="mt-4 flex gap-3 rounded-xl border border-primary/20 bg-primary-soft/50 p-4 first:mt-0">
        <Lightbulb className="mt-0.5 size-5 shrink-0 text-primary-text" weight="fill" aria-hidden />
        <div className="min-w-0 flex-1">{children}</div>
      </blockquote>
    ),
    pre: ({ children }) => (
      <pre className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface-secondary p-4 text-xs leading-4 text-foreground first:mt-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
        {children}
      </pre>
    ),
    code: ({ className, children }) => {
      const isFenced = typeof className === "string" && className.includes("language-");
      return (
        <code
          className={
            isFenced
              ? cn("font-mono", className)
              : "rounded-md bg-surface-secondary px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
          }
        >
          {children}
        </code>
      );
    },
    hr: () => <hr className="mt-8 border-border first:mt-0" />,
  };

  return (
    <div className="min-w-0 [&_img]:mt-6 [&_img]:w-full [&_img]:rounded-2xl [&_img]:border [&_img]:border-border [&_table]:mt-6 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_th]:border [&_th]:border-border [&_th]:bg-surface-secondary [&_th]:p-2 [&_th]:text-start [&_td]:border [&_td]:border-border [&_td]:p-2 [&_td]:text-start">
      <ReactMarkdown components={components}>{content}</ReactMarkdown>
    </div>
  );
}
