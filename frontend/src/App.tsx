import { useCallback, useEffect, useMemo, useState } from "react";
import { FloatingDock, type View } from "@/components/FloatingDock";
import { PostComposer } from "@/components/PostComposer";
import { FeedCard } from "@/components/FeedCard";
import { NetworkPanel } from "@/components/NetworkPanel";
import { NotificationList, NotificationPill } from "@/components/NotificationPill";
import { ProfileCard } from "@/components/ProfileCard";
import { AuthForm } from "@/components/AuthForm";
import {
  ConnectionsService,
  notificationService,
  postsService,
  session,
  userService,
  type AppNotification,
  type Connection,
  type IncomingRequest,
  type Person,
  type Post,
  type User,
} from "@/lib/api";

function Heading({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <header className="mb-10">
      <p className="font-mono text-xs text-accent">{kicker}</p>
      <h1 className="mt-3 text-5xl font-black leading-[0.9] tracking-tighter sm:text-7xl">{children}</h1>
    </header>
  );
}

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export default function App() {
  const [user, setUser] = useState<User | null>(() => session.user);
  const [view, setView] = useState<View>("feed");
  const [posts, setPosts] = useState<Post[]>([]);
  const [feedState, setFeedState] = useState<"loading" | "ready" | "error">("loading");
  const [feedError, setFeedError] = useState("");
  const [members, setMembers] = useState<Connection[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [notes, setNotes] = useState<AppNotification[]>([]);

  // userId -> display name for everyone who can appear in my feed
  const names = useMemo(() => {
    const m: Record<number, string> = {};
    if (user) m[user.id] = user.name;
    members.forEach((c) => (m[c.id] = c.name));
    return m;
  }, [user, members]);

  // a 401 from the gateway (expired / invalid token) drops us back to the login screen
  useEffect(() => {
    const h = () => setUser(null);
    window.addEventListener("loop:unauthorized", h);
    return () => window.removeEventListener("loop:unauthorized", h);
  }, []);

  const loadNetwork = useCallback(async () => {
    const [m, p, inc] = await Promise.allSettled([
      ConnectionsService.listFirstDegree(),
      ConnectionsService.discover(),
      ConnectionsService.incomingRequests(),
    ]);
    if (m.status === "fulfilled") setMembers(m.value);
    if (p.status === "fulfilled") setPeople(p.value);
    if (inc.status === "fulfilled") setIncoming(inc.value);
  }, []);

  const loadFeed = useCallback(
    async (nm: Record<number, string>) => {
      try {
        setPosts(await postsService.fetchFeed(nm));
        setFeedState("ready");
      } catch (e) {
        setFeedError(msg(e));
        setFeedState("error");
      }
    },
    [],
  );

  useEffect(() => {
    if (!user) return;
    void loadNetwork();
    const poll = window.setInterval(() => void loadNetwork(), 20_000);
    const stop = notificationService.subscribe(setNotes);
    return () => {
      window.clearInterval(poll);
      stop();
    };
  }, [user, loadNetwork]);

  // (re)load the feed whenever the name directory changes so authors show real names
  useEffect(() => {
    if (user) void loadFeed(names);
  }, [user, names, loadFeed]);

  // keyboard: 1–5 jump between views (when not typing)
  useEffect(() => {
    const order: View[] = ["feed", "network", "post", "notifications", "profile"];
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/INPUT|TEXTAREA/.test(t.tagName) || e.metaKey || e.ctrlKey) return;
      const i = Number(e.key) - 1;
      if (order[i]) setView(order[i]);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const like = useCallback(async (p: Post) => {
    setPosts((xs) => xs.map((x) => (x.id === p.id ? { ...x, likedByMe: !x.likedByMe, likes: Math.max(0, x.likes + (x.likedByMe ? -1 : 1)) } : x)));
    try {
      const r = await postsService.toggleLike(p);
      setPosts((xs) => xs.map((x) => (x.id === p.id ? { ...x, ...r } : x)));
    } catch {
      setPosts((xs) => xs.map((x) => (x.id === p.id ? p : x)));
    }
  }, []);

  if (!user) {
    return (
      <AuthForm
        onAuth={(u) => {
          setFeedState("loading");
          setUser(u);
        }}
      />
    );
  }

  const unread = notes.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen">
      <NotificationPill items={notes} onOpen={() => setView("notifications")} />
      <main key={view} className="mx-auto max-w-2xl animate-rise px-5 pb-40 pt-28">
        {view === "feed" && (
          <>
            <Heading kicker={`good to see you, ${user.name.split(" ")[0].toLowerCase()}`}>Today in your loop.</Heading>
            <div className="space-y-2">
              {posts.map((p) => (
                <FeedCard key={p.id} post={p} onLike={like} />
              ))}
              {feedState === "loading" && <p className="font-mono text-xs text-mute">loading…</p>}
              {feedState === "error" && <p role="alert" className="font-mono text-xs text-accent">{feedError}</p>}
              {feedState === "ready" && !posts.length && (
                <p className="font-mono text-xs text-mute">
                  nothing here yet — post something (3), or connect with people (2)
                </p>
              )}
            </div>
          </>
        )}

        {view === "network" && (
          <>
            <Heading kicker="first degree">Your people.</Heading>
            <NetworkPanel members={members} people={people} incoming={incoming} onChanged={() => void loadNetwork()} />
          </>
        )}

        {view === "post" && (
          <>
            <Heading kicker="new post">Say it plainly.</Heading>
            <PostComposer
              names={names}
              onPosted={(p) => {
                setPosts((xs) => [p, ...xs]);
                setFeedState("ready");
                setView("feed");
              }}
            />
          </>
        )}

        {view === "notifications" && (
          <>
            <Heading kicker={`${unread} unread`}>Activity.</Heading>
            <NotificationList items={notes} />
            {unread > 0 && (
              <button
                onClick={() => {
                  setNotes((n) => n.map((x) => ({ ...x, read: true })));
                  void notificationService.markAllRead();
                }}
                className="mt-6 font-mono text-xs text-mute transition-colors hover:text-accent"
              >
                [mark all read]
              </button>
            )}
          </>
        )}

        {view === "profile" && (
          <>
            <Heading kicker="you">Profile.</Heading>
            <ProfileCard
              user={user}
              connections={members.length}
              onSignOut={() => {
                userService.logout();
                setUser(null);
                setView("feed");
                setPosts([]);
                setMembers([]);
                setPeople([]);
                setIncoming([]);
                setNotes([]);
              }}
            />
          </>
        )}
      </main>
      <FloatingDock active={view} onChange={setView} unread={unread} requests={incoming.length} />
    </div>
  );
}
