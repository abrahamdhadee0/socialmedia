import { useState } from "react";
import { cn } from "@/lib/utils";
import { userService, type User } from "@/lib/api";

function Field({ label, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="group block">
      <span className="font-mono text-xs text-mute transition-colors group-focus-within:text-accent">{label}</span>
      <input
        {...p}
        className="mt-1 w-full border-0 border-b border-white/10 bg-transparent pb-3 pt-1 text-2xl font-semibold tracking-tight text-ink caret-accent outline-none transition-all duration-300 placeholder:text-white/15 focus:border-accent/70 focus:shadow-[0_12px_24px_-16px_rgba(255,59,48,0.6)]"
      />
    </label>
  );
}

export function AuthForm({ onAuth }: { onAuth: (u: User) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = mode === "signup" ? await userService.signup(name, email, password) : await userService.login(email, password);
      onAuth(r);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs text-accent">loop / {mode}</p>
      <h1 className="mt-4 text-6xl font-black leading-[0.88] tracking-tighter sm:text-8xl">
        {mode === "signup" ? "Meet the people who ship." : "Welcome back."}
      </h1>
      <form onSubmit={submit} className="mt-14 space-y-8">
        {mode === "signup" && <Field label="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required autoComplete="name" />}
        <Field label="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@work.com" required autoComplete="email" />
        <Field label="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={4} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        <div className="flex items-center justify-between pt-2 font-mono text-xs">
          <button type="button" onClick={() => setMode(mode === "signup" ? "login" : "signup")} className="text-mute transition-colors hover:text-ink">
            {mode === "signup" ? "have an account? log in" : "new here? sign up"}
          </button>
          <button type="submit" disabled={busy} className={cn("text-accent transition-opacity", busy && "opacity-40")}>
            {busy ? "…" : "[enter ↵]"}
          </button>
        </div>
        {err && <p className="font-mono text-xs text-accent">{err}</p>}
      </form>
    </main>
  );
}
