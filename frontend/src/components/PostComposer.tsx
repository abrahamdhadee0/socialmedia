import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { postsService, type Post } from "@/lib/api";

export function PostComposer({
  names,
  onPosted,
}: {
  names: Record<number, string>;
  onPosted: (p: Post) => void;
}) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return setPreview(undefined);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const attach = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErr("only image files can be attached");
    setErr("");
    setFile(f);
  };

  const submit = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      // posts-service takes multipart {post: json, file?: image} and uploads the image via uploader-service
      onPosted(await postsService.createPost(text.trim(), names, file));
      setText("");
      setFile(undefined);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "couldn't post — try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        attach(e.dataTransfer.files[0]);
      }}
      className={cn("group relative rounded-2xl p-1 transition-colors", drag && "bg-accent/10")}
    >
      <textarea
        autoFocus
        value={text}
        rows={4}
        placeholder="What did you ship, learn, or break today?"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void submit();
          }
        }}
        className="w-full resize-none border-0 border-b border-white/10 bg-transparent pb-4 text-3xl font-semibold leading-tight tracking-tight text-ink caret-accent outline-none transition-all duration-300 placeholder:text-white/20 focus:border-accent/70 focus:shadow-[0_14px_30px_-18px_rgba(255,59,48,0.55)] sm:text-4xl"
      />

      {preview && (
        <div className="relative mt-4 w-fit">
          <img src={preview} alt="attachment" className="max-h-56 rounded-xl border border-white/10" />
          <button
            onClick={() => setFile(undefined)}
            aria-label="Remove image"
            className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-canvas/80 text-ink hover:text-accent"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="mt-4 flex items-start justify-between gap-6 font-mono text-xs text-mute">
        <div className="flex flex-col gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 transition-colors hover:text-accent"
          >
            <ImagePlus className="size-4" /> {drag ? "drop it" : "add image / drop here"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => attach(e.target.files?.[0])} />
          {err && (
            <span role="alert" className="max-w-md text-accent">
              {err}
            </span>
          )}
        </div>
        <button
          onClick={() => void submit()}
          disabled={!text.trim() || busy}
          className={cn("shrink-0 transition-colors", text.trim() && !busy ? "text-accent" : "opacity-40")}
        >
          {busy ? "sending…" : "[enter ↵]"}
        </button>
      </div>
    </div>
  );
}
