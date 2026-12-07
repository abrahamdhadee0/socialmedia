import { useState } from "react";
import { Avatar } from "./Avatar";
import { cn } from "@/lib/utils";
import type { Connection } from "@/lib/api";

export function HoverMembers({ members }: { members: Connection[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const m = members.find((x) => x.id === hover);

  return (
    <section aria-label="Your connections">
      <div className="flex flex-wrap items-end gap-3 sm:gap-4" onMouseLeave={() => setHover(null)}>
        {members.map((c) => {
          const on = c.id === hover;
          return (
            <button
              key={c.id}
              onMouseEnter={() => setHover(c.id)}
              onFocus={() => setHover(c.id)}
              onBlur={() => setHover(null)}
              aria-label={`${c.name}, ${c.role}`}
              className={cn(
                "origin-bottom rounded-xl outline-none transition-all duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)]",
                on ? "z-10 scale-125 ring-1 ring-accent" : hover !== null ? "opacity-40" : "opacity-100",
              )}
            >
              <Avatar
                name={c.name}
                id={c.id}
                className="size-16 rounded-xl text-lg sm:size-20 sm:text-xl"
              />
            </button>
          );
        })}
      </div>
      <div className="mt-8 min-h-[7.5rem]" aria-live="polite">
        {m ? (
          <div key={m.id} className="animate-rise">
            <p className="text-5xl font-black leading-[0.9] tracking-tighter sm:text-7xl">{m.name}</p>
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-accent">{m.role}</p>
          </div>
        ) : (
          <p className="font-mono text-xs text-mute">hover a face — {members.length} in your first degree</p>
        )}
      </div>
    </section>
  );
}
