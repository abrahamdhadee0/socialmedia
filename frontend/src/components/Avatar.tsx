import { cn, initials } from "@/lib/utils";

const TONES = ["bg-zinc-800", "bg-stone-800", "bg-neutral-700", "bg-zinc-700", "bg-stone-700"];

export function Avatar({ name, id = 0, src, className }: { name: string; id?: number; src?: string; className?: string }) {
  if (src) return <img src={src} alt={name} className={cn("object-cover", className)} />;
  return (
    <div
      aria-label={name}
      className={cn(
        "grid place-items-center font-black tracking-tighter text-ink/90 select-none",
        TONES[id % TONES.length],
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
