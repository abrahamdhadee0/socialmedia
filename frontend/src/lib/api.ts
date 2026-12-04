/**
 * Service layer for the Spring Boot microservices behind the API Gateway (:8080).
 *
 * Gateway routes (APIGateway/application.yml) strip the first two path segments:
 *   /api/v1/users/**          -> user-service          /users/**          (public)
 *   /api/v1/posts/**          -> posts-service         /posts/**          (JWT)
 *   /api/v1/connections/**    -> connections-service   /connections/**    (JWT)
 *   /api/v1/notifications/**  -> notification-service  /notifications/**  (JWT)
 *   /api/v1/uploads/**        -> uploader-service      /uploads/**        (JWT)
 *
 * There is NO mock fallback: every failure surfaces as an ApiError with the backend's message.
 */

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api/v1";
const TOKEN_KEY = "loop.token";

/* ───────────────────────── types ───────────────────────── */

export interface User {
  id: number;
  name: string;
  email: string;
  headline?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface Post {
  id: number;
  userId: number;
  author: { id: number; name: string; headline?: string };
  content: string;
  mediaUrl?: string;
  createdAt: string;
  likes: number;
  likedByMe: boolean;
  featured?: boolean;
}

/** A first-degree connection. `id` is the user-service user id. */
export interface Connection {
  id: number;
  name: string;
  role: string;
}

export type RelationStatus = "NONE" | "OUTGOING" | "INCOMING" | "CONNECTED";

export interface Person {
  userId: number;
  name: string;
  status: RelationStatus;
}

export interface IncomingRequest {
  userId: number;
  name: string;
}

export interface AppNotification {
  id: number;
  message: string;
  createdAt: string;
  read: boolean;
}

/* ───────────────────────── session / JWT ───────────────────────── */

interface Claims {
  sub?: string;
  email?: string;
  name?: string;
  exp?: number;
}

/** The login endpoint returns the bare JWT; strip stray whitespace / JSON quotes. */
export function cleanToken(raw: string): string {
  return raw.trim().replace(/^["']+|["']+$/g, "").trim();
}

function decodeJwt(token: string): Claims | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(b64)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(json) as Claims;
  } catch {
    return null;
  }
}

export const session = {
  get token(): string | null {
    const t = localStorage.getItem(TOKEN_KEY);
    if (!t) return null;
    const c = decodeJwt(t);
    if (!c || (c.exp && c.exp * 1000 < Date.now())) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return t;
  },
  /** The real user, decoded from the JWT (sub = id, claims: email + name). */
  get user(): User | null {
    const t = this.token;
    const c = t ? decodeJwt(t) : null;
    if (!c?.sub) return null;
    const email = c.email ?? "";
    return { id: Number(c.sub), email, name: c.name ?? (email.split("@")[0] || "Member") };
  },
  set(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

/* ───────────────────────── http core ───────────────────────── */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function describeError(status: number, body: string, statusText: string): string {
  try {
    const j = JSON.parse(body) as Record<string, unknown>;
    const sub = Array.isArray(j.subErrors) ? (j.subErrors as string[]).join(", ") : "";
    const msg = (j.error ?? j.message ?? sub) as string | undefined;
    if (msg && msg !== "Internal Server Error") return msg;
  } catch {
    /* not JSON */
  }
  if (status === 401) return "Your session expired — please log in again";
  if (status === 404) return "Endpoint not found — is that service running and routed by the gateway?";
  if (status >= 500) return `Server error (${status}) — check the gateway / service logs`;
  return body.trim().slice(0, 160) || statusText || `Request failed (${status})`;
}

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = session.token;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Can't reach the API gateway (localhost:8080) — is it running?");
  }

  const text = await res.text();
  if (!res.ok) {
    if (res.status === 401 && token) {
      session.clear();
      window.dispatchEvent(new Event("loop:unauthorized"));
    }
    throw new ApiError(res.status, describeError(res.status, text, res.statusText));
  }
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T; // bare strings (JWT, upload URL)
  }
}

/* ───────────────────────── 1 · user-service ───────────────────────── */

export const userService = {
  async login(email: string, password: string): Promise<User> {
    const raw = await http<string>("/users/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const token = cleanToken(String(raw));
    if (!decodeJwt(token)) throw new ApiError(0, "Login succeeded but the server returned an invalid token");
    session.set(token);
    const user = session.user;
    if (!user) throw new ApiError(0, "Could not read the user from the token");
    return user;
  },

  async signup(name: string, email: string, password: string): Promise<User> {
    await http("/users/auth/signup", { method: "POST", body: JSON.stringify({ name, email, password }) });
    return userService.login(email, password);
  },

  logout: () => session.clear(),
};

/* ───────────────────────── 2 · posts-service ───────────────────────── */

interface PostDto {
  id: number;
  content: string;
  imageUrl?: string | null;
  userId: number;
  createdAt: string;
}

const toPost = (p: PostDto, names: Record<number, string>): Post => ({
  id: p.id,
  userId: p.userId,
  author: { id: p.userId, name: names[p.userId] ?? `Member ${p.userId}` },
  content: p.content,
  mediaUrl: p.imageUrl ?? undefined,
  createdAt: p.createdAt,
  likes: 0, // the posts-service exposes no like counts yet
  likedByMe: false,
});

export const postsService = {
  /** Own posts + first-degree connections' posts. `names` maps userId -> display name. */
  async fetchFeed(names: Record<number, string>): Promise<Post[]> {
    const rows = await http<PostDto[]>("/posts/core/feed");
    return rows.map((p, i) => ({ ...toPost(p, names), featured: i === 0 }));
  },

  /** multipart: part "post" = JSON {content}, optional part "file" = image (posts-service uploads it). */
  async createPost(content: string, names: Record<number, string>, file?: File): Promise<Post> {
    const body = new FormData();
    body.append("post", new Blob([JSON.stringify({ content })], { type: "application/json" }));
    if (file) body.append("file", file);
    const p = await http<PostDto>("/posts/core", { method: "POST", body });
    return toPost(p, names);
  },

  async toggleLike(post: Post): Promise<Pick<Post, "likes" | "likedByMe">> {
    await http(`/posts/likes/${post.id}`, { method: post.likedByMe ? "DELETE" : "POST" });
    return { likedByMe: !post.likedByMe, likes: Math.max(0, post.likes + (post.likedByMe ? -1 : 1)) };
  },
};

/* ───────────────────────── 3 · connections-service ───────────────────────── */

export const ConnectionsService = {
  async listFirstDegree(): Promise<Connection[]> {
    const me = session.user?.id;
    if (me == null) return [];
    const rows = await http<{ userId: number; name: string }[]>(`/connections/core/${me}/first-degree`);
    return rows.map((r) => ({ id: r.userId, name: r.name, role: "Connection" }));
  },

  /** Everyone else registered, with their relationship to me. */
  discover: () => http<Person[]>("/connections/core/discover"),

  incomingRequests: () => http<IncomingRequest[]>("/connections/core/requests/incoming"),

  sendRequest: (userId: number) => http<void>(`/connections/core/request/${userId}`, { method: "POST" }),
  acceptRequest: (userId: number) => http<void>(`/connections/core/accept/${userId}`, { method: "POST" }),
  rejectRequest: (userId: number) => http<void>(`/connections/core/reject/${userId}`, { method: "POST" }),
};

/* ───────────────────────── 4 · notification-service ───────────────────────── */

export const notificationService = {
  list: () => http<AppNotification[]>("/notifications/core"),

  markAllRead: () => http<void>("/notifications/core/read-all", { method: "POST" }),

  /** Polled alerts. Returns an unsubscribe fn. */
  subscribe(onData: (n: AppNotification[]) => void, everyMs = 15_000): () => void {
    let stop = false;
    const tick = async () => {
      try {
        const rows = await notificationService.list();
        if (!stop) onData(rows);
      } catch {
        /* transient; next tick retries */
      }
    };
    void tick();
    const id = window.setInterval(tick, everyMs);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  },
};

/* ───────────────────────── 5 · uploader-service ───────────────────────── */

export const uploaderService = {
  /** Standalone upload -> media URL (posts-service calls this itself when a post has an image). */
  async upload(file: File): Promise<{ url: string }> {
    const body = new FormData();
    body.append("file", file);
    const raw = await http<string>("/uploads/file", { method: "POST", body });
    return { url: cleanToken(String(raw)) };
  },
};
