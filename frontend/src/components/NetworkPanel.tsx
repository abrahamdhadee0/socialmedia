import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { HoverMembers } from "./HoverMembers";
import { cn } from "@/lib/utils";
import { ConnectionsService, type Connection, type IncomingRequest, type Person } from "@/lib/api";

function Label({ n, children, count }: { n: string; children: React.ReactNode; count?: number }) {
  return (
    <div className="mb-5 flex items-baseline gap-3 border-b border-white/10 pb-3 font-mono text-xs">
      <span className="text-accent">{n}</span>
      <span className="text-mute">{children}</span>
      {count !== undefined && <span className="ml-auto text-mute">{count}</span>}
    </div>
  );
}

export function NetworkPanel({
  members,
  people,
  incoming,
  onChanged,
}: {
  members: Connection[];
  people: Person[];
  incoming: IncomingRequest[];
  onChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");

  const act = async (id: number, fn: (id: number) => Promise<void>) => {
    setBusy(id);
    setErr("");
    try {
      await fn(id);
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  const discover = useMemo(
    () =>
      people
        .filter((p) => p.status !== "CONNECTED" && p.status !== "INCOMING")
        .filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())),
    [people, q],
  );

  return (
    <div className="space-y-16">
      {err && <p className="font-mono text-xs text-accent">{err}</p>}

      {incoming.length > 0 && (
        <section aria-label="Incoming requests">
          <Label n="01" count={incoming.length}>
            requests
          </Label>
          <ul className="divide-y divide-white/10">
            {incoming.map((r) => (
              <li key={r.userId} className="flex items-center gap-4 py-4">
                <Avatar name={r.name} id={r.userId} className="size-12 rounded-xl text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xl font-semibold tracking-tight">{r.name}</p>
                  <p className="font-mono text-xs text-mute">wants to connect</p>
                </div>
                <button
                  disabled={busy === r.userId}
                  onClick={() => void act(r.userId, ConnectionsService.acceptRequest)}
                  aria-label={`Accept ${r.name}`}
                  className="flex items-center gap-1.5 rounded-full border border-accent/60 px-4 py-2 font-mono text-xs text-accent transition-colors hover:bg-accent hover:text-white disabled:opacity-40"
                >
                  <Check className="size-3.5" /> accept
                </button>
                <button
                  disabled={busy === r.userId}
                  onClick={() => void act(r.userId, ConnectionsService.rejectRequest)}
                  aria-label={`Decline ${r.name}`}
                  className="grid size-9 place-items-center rounded-full border border-white/10 text-mute transition-colors hover:text-ink disabled:opacity-40"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <Label n={incoming.length ? "02" : "01"} count={members.length}>
          your people
        </Label>
        {members.length ? (
          <HoverMembers members={members} />
        ) : (
          <p className="font-mono text-xs text-mute">no connections yet — find someone below</p>
        )}
      </section>

      <section aria-label="Discover people">
        <Label n={incoming.length ? "03" : "02"} count={discover.length}>
          discover
        </Label>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="search by name"
          className="mb-2 w-full border-0 border-b border-white/10 bg-transparent pb-3 text-2xl font-semibold tracking-tight text-ink caret-accent outline-none transition-all duration-300 placeholder:text-white/15 focus:border-accent/70 focus:shadow-[0_12px_24px_-16px_rgba(255,59,48,0.6)]"
        />
        <ul className="divide-y divide-white/10">
          {discover.map((p) => (
            <li key={p.userId} className="flex items-center gap-4 py-4">
              <Avatar name={p.name} id={p.userId} className="size-12 rounded-xl text-sm" />
              <p className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">{p.name}</p>
              {p.status === "OUTGOING" ? (
                <span className="font-mono text-xs text-mute">requested</span>
              ) : (
                <button
                  disabled={busy === p.userId}
                  onClick={() => void act(p.userId, ConnectionsService.sendRequest)}
                  className={cn(
                    "rounded-full border border-white/10 px-4 py-2 font-mono text-xs text-ink transition-colors",
                    "hover:border-accent hover:text-accent disabled:opacity-40",
                  )}
                >
                  [connect]
                </button>
              )}
            </li>
          ))}
        </ul>
        {!discover.length && (
          <p className="pt-4 font-mono text-xs text-mute">
            {q ? "no one matches that name" : "no one new yet — other accounts appear here once they sign up"}
          </p>
        )}
      </section>
    </div>
  );
}
