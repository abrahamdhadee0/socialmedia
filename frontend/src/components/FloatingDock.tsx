import { Home, Users, Plus, Bell, User as UserIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type View = "feed" | "network" | "post" | "notifications" | "profile";

const ITEMS: { id: View; label: string; icon: LucideIcon; key: string }[] = [
  { id: "feed", label: "Feed", icon: Home, key: "1" },
  { id: "network", label: "Network", icon: Users, key: "2" },
  { id: "post", label: "Post", icon: Plus, key: "3" },
  { id: "notifications", label: "Alerts", icon: Bell, key: "4" },
  { id: "profile", label: "Profile", icon: UserIcon, key: "5" },
];

export function FloatingDock({
  active,
  onChange,
  unread = 0,
  requests = 0,
}: {
  active: View;
  onChange: (v: View) => void;
  unread?: number;
  requests?: number;
}) {
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/10 bg-surface/90 p-1.5 backdrop-blur-md"
    >
      <ul className="flex items-center gap-1">
        {ITEMS.map(({ id, label, icon: Icon, key }) => {
          const on = id === active;
          return (
            <li key={id} className="relative">
              <button
                onClick={() => onChange(id)}
                aria-label={label}
                aria-current={on ? "page" : undefined}
                title={`${label} [${key}]`}
                className={cn(
                  "group relative grid size-11 place-items-center rounded-full transition-all duration-200 active:scale-90",
                  on ? "bg-white/10 text-ink" : "text-mute hover:-translate-y-0.5 hover:bg-white/5 hover:text-ink",
                  id === "post" && !on && "text-ink",
                )}
              >
                <Icon className="size-[18px]" strokeWidth={on ? 2.4 : 1.8} />
                {((id === "notifications" && unread > 0) || (id === "network" && requests > 0)) && (
                  <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />
                )}
                <span className="pointer-events-none absolute -top-9 rounded-md border border-white/10 bg-canvas px-2 py-1 font-mono text-[10px] text-mute opacity-0 transition-opacity group-hover:opacity-100">
                  {label}
                </span>
              </button>
              <span
                className={cn(
                  "absolute -bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent transition-all duration-300",
                  on ? "scale-100 opacity-100" : "scale-0 opacity-0",
                )}
              />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
