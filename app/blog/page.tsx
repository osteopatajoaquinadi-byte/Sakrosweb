import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { blogPosts } from "@/lib/blog-posts";

export const metadata: Metadata = pageMetadata({
  title: "Blog de kinesiología, osteopatía y vuelta al deporte",
  description:
    "Artículos sobre vuelta al deporte, dolor recurrente y recuperación funcional, desde Sakros en Viña del Mar.",
  path: "/blog",
});

export default function BlogIndexPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-3xl font-bold text-slate-900 mb-10">Blog</h1>
      <div className="space-y-10">
        {blogPosts
          .filter((post) => !post.draft)
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((post) => (
          <article key={post.slug} className="border-b border-slate-200 pb-8">
            <Link href={`/blog/${post.slug}`}>
              <h2 className="text-xl font-semibold text-slate-900 hover:text-teal-700 mb-2">
                {post.title}
              </h2>
            </Link>
            {post.serie === "comunidad" && (
              <p className="text-xs font-semibold text-teal-800 mb-1">
                Tema del mes · Comunidad Sakros
              </p>
            )}
            <p className="text-sm text-slate-500 mb-3">
              {new Date(post.date).toLocaleDateString("es-CL", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
            <p className="text-slate-600">{post.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
