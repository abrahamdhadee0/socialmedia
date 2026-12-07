import { Bell } from "lucide-react";
import { cn, timeAgo } from "@/lib/utils";
import type { AppNotification } from "@/lib/api";

/** Floating top-center pill: latest unread alert, or a quiet "all caught up". */
export function NotificationPill({ items, onOpen }: { items: AppNotification[]; onOpen: () => void }) {
  const latest = items.find((n) => !n.read);
  const unread = items.filter((n) => !n.read).length;
  return (
    <button
      onClick={onOpen}
      className="fixed left-1/2 top-5 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/10 bg-surface/90 py-2 pl-3 pr-4 backdrop-blur-md transition-colors hover:border-accent/50"
    >
      <span className="relative grid size-5 place-items-center">
        <Bell className="size-3.5 text-mute" />
        {unread > 0 && <span className="absolute right-0 top-0 size-1.5 animate-pulse rounded-full bg-accent" />}
      </span>
      <span className="truncate font-mono text-xs text-mute">
        {latest ? <span className="text-ink">{latest.message}</span> : "all caught up"}
      </span>
      {unread > 1 && <span className="font-mono text-xs text-accent">+{unread - 1}</span>}
    </button>
  );
}

export function NotificationList({ items }: { items: AppNotification[] }) {
  if (!items.length) return <p className="font-mono text-xs text-mute">nothing yet — likes and new posts from your connections show up here</p>;
  return (
    <ul className="divide-y divide-white/10 border-y border-white/10">
      {items.map((n) => (
        <li key={n.id} className="flex items-center gap-4 py-5">
          <span className={cn("size-1.5 shrink-0 rounded-full", n.read ? "bg-white/10" : "bg-accent")} />
          <div className="min-w-0 flex-1">
            <p className={cn("text-lg font-semibold tracking-tight", n.read && "text-mute")}>{n.message}</p>
            <p className="font-mono text-xs text-mute">{timeAgo(n.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
