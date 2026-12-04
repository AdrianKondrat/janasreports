import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, ChevronUp, ExternalLink, MessageCircle, Trash2 } from "lucide-react";
import { strings, type Lang } from "./strings";

type Source = { n: number; itemId: string; title: string; guest: string | null; url: string | null; snippet: string };
type Rec = { itemId: string; type: string; title: string; url: string | null };
type Booking = { url: string | null; mailto: string | null; linkedin: string };
type Msg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  recommend?: Rec[];
  booking?: Booking | null;
  error?: string;
  pending?: boolean;
};

const KEY = "jr-chat-v1";
const MAX = 500;
const uid = () => Math.random().toString(36).slice(2, 10);

/** Keep links on the current origin when they point at the production domain (so local/staging stays local). */
const localUrl = (u: string | null) => (u ? u.replace(/^https:\/\/janasreports\.eu/, "") : null);
const isExternal = (u: string) => /^https?:\/\//.test(u);

function Linked({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  const ext = isExternal(href);
  return (
    <a href={href} className={className} {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

/** Renders the answer text with [n] markers turned into links to the matching source. */
function AnswerText({ text, sources }: { text: string; sources?: Source[] }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[(\d+)\]$/);
        if (!m) return <span key={i}>{p}</span>;
        const s = sources?.find((x) => x.n === Number(m[1]));
        const href = localUrl(s?.url ?? null);
        return href ? (
          <Linked key={i} href={href} className="mx-0.5 rounded bg-eu/15 px-1 align-baseline text-[0.8em] font-semibold text-eu-deep no-underline hover:bg-eu/25">
            {m[1]}
          </Linked>
        ) : (
          <span key={i} className="text-muted-foreground">{p}</span>
        );
      })}
    </>
  );
}

export default function ChatWidget({ lang = "pl" }: { lang?: Lang }) {
  const t = strings[lang];
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [lift, setLift] = useState(false);
  const msgsRef = useRef<Msg[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const panelInput = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const abort = useRef<AbortController | null>(null);
  msgsRef.current = msgs;

  // Restore after hydration (sessionStorage: survives navigation inside the site, not a new visit).
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved) {
        setOpen(Boolean(saved.open));
        setMsgs(Array.isArray(saved.msgs) ? saved.msgs : []);
      }
    } catch {}
    // The collaboration page has a sticky bottom CTA bar on small screens; sit above it.
    setLift(Boolean(document.querySelector('[data-cta="sticky"]')));
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ open, msgs: msgs.filter((m) => !m.pending) }));
    } catch {}
  }, [open, msgs]);

  // Keep the newest text in view while streaming.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, open]);
  useEffect(() => {
    if (open) panelInput.current?.focus({ preventScroll: true });
  }, [open]);

  const minimise = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const q = raw.trim().slice(0, MAX);
      if (!q || busy) return;
      setOpen(true);
      setDraft("");
      const history = msgsRef.current.filter((m) => !m.error && !m.pending && m.content).map(({ role, content }) => ({ role, content }));
      const id = uid();
      setMsgs((p) => [...p, { id: uid(), role: "user", content: q }, { id, role: "assistant", content: "", pending: true }]);
      setBusy(true);
      const patch = (fn: (m: Msg) => Msg) => setMsgs((p) => p.map((m) => (m.id === id ? fn(m) : m)));
      const ctl = new AbortController();
      abort.current = ctl;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, messages: [...history, { role: "user", content: q }] }),
          signal: ctl.signal,
        });
        if (!res.ok || !res.body) {
          const code = (await res.json().catch(() => ({}))).error;
          patch((m) => ({ ...m, pending: false, error: t.errors[code] ? code : "upstream" }));
          return;
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let at: number;
          while ((at = buf.indexOf("\n\n")) !== -1) {
            const line = buf.slice(0, at).trim();
            buf = buf.slice(at + 2);
            if (!line.startsWith("data:")) continue;
            const ev = JSON.parse(line.slice(5));
            if (ev.type === "token") patch((m) => ({ ...m, content: m.content + ev.t }));
            else if (ev.type === "final") patch((m) => ({ ...m, pending: false, sources: ev.sources, recommend: ev.recommend, booking: ev.booking }));
            else if (ev.type === "error") patch((m) => ({ ...m, pending: false, error: t.errors[ev.code] ? ev.code : "upstream" }));
          }
        }
        patch((m) => ({ ...m, pending: false }));
      } catch (e: any) {
        if (e?.name !== "AbortError") patch((m) => ({ ...m, pending: false, error: "network" }));
      } finally {
        setBusy(false);
        abort.current = null;
      }
    },
    [busy, lang, t],
  );

  const clear = () => {
    abort.current?.abort();
    setMsgs([]);
    setBusy(false);
  };

  const form = (id: string, ref?: React.Ref<HTMLInputElement>, className = "") => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(draft);
      }}
      className={`flex items-center gap-1 ${className}`}
    >
      <label htmlFor={id} className="sr-only">{t.placeholder}</label>
      <input
        id={id}
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
        placeholder={t.placeholder}
        autoComplete="off"
        enterKeyHint="send"
        className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none placeholder:text-current/55"
      />
      <button
        type="submit"
        disabled={!draft.trim() || busy}
        aria-label={t.send}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-eu text-white transition-opacity disabled:opacity-40"
      >
        <ArrowUp className="size-4" />
      </button>
    </form>
  );

  const bottom = lift ? "bottom-[5.5rem] md:bottom-4" : "bottom-4";

  return (
    <div className="font-sans print:hidden">
      {/* ---------- collapsed: pill on >=640px, round bubble below ---------- */}
      {!open && (
        <>
          <div className={`fixed right-4 ${bottom} z-50 hidden w-[300px] items-center rounded-full border border-white/15 bg-ink py-1 pr-1 pl-1 text-white shadow-lg sm:flex motion-safe:animate-in motion-safe:fade-in`}>
            <MessageCircle className="ml-2.5 size-4 shrink-0 text-eu" aria-hidden />
            {form("chat-pill-input", undefined, "min-w-0 flex-1")}
            <button
              ref={launcher}
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t.expand}
              className="mr-1 grid size-8 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <ChevronUp className="size-4" />
              {msgs.length > 0 && <span className="absolute -top-1 -right-0 size-2.5 rounded-full bg-eu ring-2 ring-ink" aria-hidden />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t.open}
            className={`fixed right-4 ${bottom} z-50 grid size-14 place-items-center rounded-full bg-ink text-white shadow-lg ring-1 ring-white/15 sm:hidden`}
          >
            <MessageCircle className="size-6" />
            {msgs.length > 0 && <span className="absolute top-1 right-1 size-3 rounded-full bg-eu ring-2 ring-ink" aria-hidden />}
          </button>
        </>
      )}

      {/* ---------- expanded panel ---------- */}
      {open && (
        <section
          role="dialog"
          aria-label={t.title}
          onKeyDown={(e) => e.key === "Escape" && minimise()}
          className={`fixed right-3 ${bottom} z-50 flex max-h-[min(640px,calc(100dvh-1.5rem))] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-2xl sm:right-4 sm:w-[390px] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2`}
        >
          <header className="flex items-center gap-2 bg-ink px-4 py-3 text-white">
            <MessageCircle className="size-4 text-eu" aria-hidden />
            <h2 className="flex-1 text-sm font-semibold">{t.title}</h2>
            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide">{t.badge}</span>
            {msgs.length > 0 && (
              <button type="button" onClick={clear} aria-label={t.clear} title={t.clear} className="grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
                <Trash2 className="size-4" />
              </button>
            )}
            <button type="button" onClick={minimise} aria-label={t.minimise} title={t.minimise} className="grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
              <ChevronDown className="size-5" />
            </button>
          </header>

          <div ref={listRef} role="log" aria-live="polite" className="min-h-[180px] flex-1 space-y-4 overflow-y-auto px-4 py-4 text-[15px] leading-relaxed">
            {msgs.length === 0 && (
              <div>
                <p className="text-muted-foreground">{t.intro}</p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  {t.chips.map((c) => (
                    <button key={c} type="button" onClick={() => send(c)} className="rounded-full border border-border bg-muted px-3 py-1.5 text-left text-sm hover:bg-mist">
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-3.5 py-2 text-white">{m.content}</p>
                </div>
              ) : (
                <div key={m.id} className="space-y-3">
                  {m.content ? (
                    <p className="whitespace-pre-wrap"><AnswerText text={m.content} sources={m.sources} /></p>
                  ) : m.pending ? (
                    <p className="text-muted-foreground motion-safe:animate-pulse">{t.thinking}</p>
                  ) : null}
                  {m.error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{t.errors[m.error]}</p>}

                  {m.recommend && m.recommend.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t.recommended}</p>
                      <ul className="space-y-1.5">
                        {m.recommend.map((r) => r.url && (
                          <li key={r.itemId}>
                            <Linked href={localUrl(r.url)!} className="group flex items-start gap-2 rounded-lg border border-border p-2.5 no-underline hover:border-eu hover:bg-muted">
                              <span className="mt-0.5 shrink-0 rounded bg-eu/15 px-1.5 py-0.5 text-[10px] font-semibold text-eu-deep uppercase">{t.types[r.type] ?? r.type}</span>
                              <span className="flex-1 text-sm leading-snug">{r.title}</span>
                              {isExternal(localUrl(r.url)!) && <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
                            </Linked>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t.sources}</p>
                      <ol className="space-y-1 text-sm">
                        {m.sources.map((s) => s.url && (
                          <li key={s.n} className="flex gap-2">
                            <span className="text-muted-foreground">[{s.n}]</span>
                            <Linked href={localUrl(s.url)!} className="text-eu-deep underline-offset-2 hover:underline">
                              {s.guest ? `${s.guest.split(",")[0]}: ` : ""}{s.title}
                            </Linked>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {m.booking && (
                    <div className="rounded-xl border border-eu/40 bg-eu/10 p-3">
                      <p className="mb-2 text-sm font-semibold">{t.booking.title}</p>
                      <div className="flex flex-wrap gap-2">
                        {m.booking.url && <Linked href={m.booking.url} className="rounded-md bg-eu px-3 py-2 text-sm font-semibold text-white no-underline">{t.booking.book}</Linked>}
                        {m.booking.mailto && <Linked href={m.booking.mailto} className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white no-underline">{t.booking.email}</Linked>}
                        {!m.booking.url && !m.booking.mailto && <Linked href={m.booking.linkedin} className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white no-underline">{t.booking.linkedin}</Linked>}
                      </div>
                    </div>
                  )}
                </div>
              ),
            )}
          </div>

          <div className="border-t border-border bg-background px-3 pt-2 pb-3">
            {form("chat-panel-input", panelInput, "rounded-full border border-border bg-background pl-1 focus-within:border-eu focus-within:ring-2 focus-within:ring-eu/30")}
            <p className="mt-2 px-1 text-[11px] leading-snug text-muted-foreground">{t.disclosure}</p>
          </div>
        </section>
      )}
    </div>
  );
}
