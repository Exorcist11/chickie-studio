import * as React from "react";
import { RemoteImage } from "@/components/common/RemoteImage";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import { PostSummary } from "@/types/content";

export interface PostCardProps {
  post: PostSummary;
}

export const PostCard: React.FC<PostCardProps> = ({ post }) => (
  <Link
    href={`/blog/${post.slug}`}
    className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-line shadow-card hover:shadow-raised transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
  >
    <div className="relative aspect-[16/10] bg-ivory">
      <RemoteImage
        src={post.thumbnailUrl}
        alt={post.title}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover"
      />
    </div>
    <div className="p-5 space-y-2">
      <time dateTime={post.createdAt} className="text-xs text-ink-muted">
        {formatDate(post.createdAt)}
      </time>
      <h2 className="font-serif text-lg font-medium text-ink line-clamp-2 group-hover:text-burgundy transition-colors">
        {post.title}
      </h2>
      {post.summary && <p className="text-sm text-ink-muted line-clamp-3">{post.summary}</p>}
    </div>
  </Link>
);
