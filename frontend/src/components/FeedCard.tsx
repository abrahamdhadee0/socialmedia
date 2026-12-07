import { Heart, ArrowUpRight } from "lucide-react";
import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";
import { Avatar } from "./Avatar";
import { cn, timeAgo } from "@/lib/utils";
import type { Post } from "@/lib/api";

export function FeedCard({ post, onLike }: { post: Post; onLike: (p: Post) => void }) {
  const big = post.featured;
  return (
    <CardContainer containerClassName="py-3" className="w-full">
      <CardBody
        className={cn(
          "h-auto w-full rounded-2xl border border-white/10 bg-surface p-6 transition-colors duration-300 hover:border-accent/40 sm:p-8",
        )}
      >
        <CardItem translateZ={30} className="flex w-full items-center gap-3">
          <Avatar name={post.author.name} id={post.userId} className="size-10 rounded-xl text-sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{post.author.name}</p>
            <p className="truncate font-mono text-xs text-mute">{post.author.headline}</p>
          </div>
          <span className="ml-auto font-mono text-xs text-mute">{timeAgo(post.createdAt)}</span>
        </CardItem>

        <CardItem
          as="p"
          translateZ={60}
          className={cn(
            "mt-6 block w-full text-ink",
            big ? "text-3xl font-black leading-[1.05] tracking-tighter sm:text-4xl" : "text-xl font-semibold leading-snug tracking-tight",
          )}
        >
          {post.content}
        </CardItem>

        {post.mediaUrl && (
          <CardItem translateZ={80} className="mt-6 w-full">
            <img src={post.mediaUrl} alt="" className="max-h-72 w-full rounded-xl border border-white/10 object-cover" />
          </CardItem>
        )}

        <div className="mt-8 flex w-full items-center justify-between">
          <CardItem translateZ={40} as="button" onClick={() => onLike(post)} aria-pressed={post.likedByMe}
            className={cn(
              "flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-xs transition-colors active:scale-95",
              post.likedByMe ? "text-accent" : "text-mute hover:text-ink",
            )}
          >
            <Heart className="size-4" fill={post.likedByMe ? "currentColor" : "none"} />
            {post.likes}
          </CardItem>
          <CardItem translateZ={40} className="font-mono text-xs text-mute">
            <span className="flex items-center gap-1">
              open <ArrowUpRight className="size-3.5" />
            </span>
          </CardItem>
        </div>
      </CardBody>
    </CardContainer>
  );
}
