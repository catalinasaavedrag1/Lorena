"use client";

import Link from "next/link";
import { Clock } from "lucide-react";
import type { Article } from "@/domain";
import { cn } from "@/lib/cn";
import { ArticleCover } from "./article-blocks";
import { ARTICLE_KIND_LABELS, articleHref } from "./lib";

/** Tarjeta editorial de artículo, paleta o guía. */
export function ArticleCard({ article, className, large }: { article: Article; className?: string; large?: boolean }) {
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <ArticleCover article={article} decorative className="transition-opacity group-hover:opacity-95" />
      <p className="mt-3 flex items-center gap-2 text-[11px] tracking-wider text-ink-soft uppercase">
        {ARTICLE_KIND_LABELS[article.kind]}
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1 normal-case">
          <Clock className="size-3" aria-hidden /> {article.readingMinutes} min de lectura
        </span>
      </p>
      <h3 className={cn("mt-1 font-serif leading-snug", large ? "text-2xl" : "text-lg")}>
        <Link href={articleHref(article)} className="after:absolute after:inset-0 hover:text-olive-deep">
          {article.title}
        </Link>
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{article.excerpt}</p>
    </article>
  );
}
