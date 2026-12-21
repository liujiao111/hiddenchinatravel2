import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import Image from "next/image";
import { LocaleLink as Link } from "@/components/locale-link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function headingId(children: ReactNode) {
  return String(children)
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

const components = {
  h2: ({ children, ...props }: ComponentPropsWithoutRef<"h2">) => {
    const explicit = typeof children === "string" && /^(.*) \{#([a-z][a-z0-9-]*)\}$/.exec(children);
    return <h2 id={explicit ? explicit[2] : headingId(children)} {...props}>{explicit ? explicit[1] : children}</h2>;
  },
  h3: ({ children, ...props }: ComponentPropsWithoutRef<"h3">) => <h3 id={headingId(children)} {...props}>{children}</h3>,
  a: ({ href = "", children, ...props }: ComponentPropsWithoutRef<"a">) => {
    if (href.startsWith("/whatsapp?")) {
      const params = new URLSearchParams(href.slice("/whatsapp?".length));
      const message = params.get("text");
      const requestedLocation = params.get("cta");
      const ctaLocation = requestedLocation === "article_gorge_transfer_compare" || requestedLocation === "article_gorge_transfer_end" ? requestedLocation : undefined;
      if (message) return <a href={buildWhatsAppMessageUrl(message)} target="_blank" rel="noopener noreferrer" data-cta-location={ctaLocation} {...props}>{children}</a>;
    }
    if (href.startsWith("#")) return <a href={href} {...props}>{children}</a>;
    if (href.startsWith("/go/")) return <a href={href} rel="sponsored nofollow">{children}</a>;
    if (href.startsWith("/")) return <Link href={href} data-cta-location={href.startsWith("/experiences/") || href==="/yunnan-experiences" ? "article_inline_experience" : href === "/yunnan-private-driver" ? "article_inline_private_driver" : href === "/private-yunnan-tours" ? "article_inline_private_tours" : undefined}>{children}</Link>;
    return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
  },
  img: ({ src = "", alt = "" }: ComponentPropsWithoutRef<"img">) => (
    <span className="article-image">
      <Image src={String(src)} alt={alt} fill unoptimized sizes="(max-width: 900px) 100vw, 760px" />
    </span>
  ),
  table: ({ children }: ComponentPropsWithoutRef<"table">) => <div className="article-table"><table>{children}</table></div>,
};

export function MarkdownContent({ children, compact = false }: { children: string; compact?: boolean }) {
  return <div className={compact ? "markdown-content compact" : "markdown-content"}>
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children}</ReactMarkdown>
  </div>;
}
