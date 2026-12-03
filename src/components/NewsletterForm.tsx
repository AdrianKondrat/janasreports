import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  placeholder: string;
  cta: string;
  invalid: string;
  redirect: string;
  fallbackUrl: string;
  /** Optional POST endpoint (e.g. Buttondown, ConvertKit, Cloudflare Worker). */
  endpoint?: string;
  /** MailerLite embedded-form URL (…/forms/<id>/subscribe). Takes precedence over `endpoint`. */
  mailerliteUrl?: string;
  /** Message shown after a successful signup (defaults to a check mark). */
  success?: string;
  variant?: "light" | "dark";
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function NewsletterForm({
  placeholder,
  cta,
  invalid,
  redirect,
  fallbackUrl,
  endpoint,
  mailerliteUrl,
  success = "✓",
  variant = "light",
}: Props) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "loading" | "done">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setStatus("error");
      setMessage(invalid);
      return;
    }
    setStatus("loading");

    if (mailerliteUrl) {
      try {
        const body = new FormData();
        body.append("fields[email]", email.trim());
        body.append("ml-submit", "1");
        body.append("anticsrf", "true");
        const res = await fetch(mailerliteUrl, { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.success === false) throw new Error(String(res.status));
        setStatus("done");
        setMessage(success);
        return;
      } catch {
        /* fall through to LinkedIn */
      }
    } else if (endpoint) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        if (!res.ok) throw new Error(String(res.status));
        setStatus("done");
        setMessage(success);
        return;
      } catch {
        /* fall through to LinkedIn */
      }
    }

    // No mailing backend yet: send readers to the LinkedIn newsletter.
    setMessage(redirect);
    window.open(fallbackUrl, "_blank", "noopener");
    setStatus("done");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full max-w-md">
      <div
        className={cn(
          "flex items-stretch gap-1 rounded-md p-1 ring-1 transition-shadow focus-within:ring-2 focus-within:ring-eu",
          variant === "light" ? "bg-white ring-black/10" : "bg-white/5 ring-white/15",
        )}
      >
        <label htmlFor={`nl-${variant}`} className="sr-only">
          {placeholder}
        </label>
        <Input
          id={`nl-${variant}`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === "error") setStatus("idle");
          }}
          placeholder={placeholder}
          aria-invalid={status === "error"}
          aria-describedby={`nl-msg-${variant}`}
          className={cn(
            "h-10 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0",
            variant === "dark" && "text-white placeholder:text-white/50",
          )}
        />
        <Button
          type="submit"
          disabled={status === "loading"}
          className="h-10 rounded-[5px] bg-ink px-5 font-condensed text-[15px] font-bold tracking-wide text-white hover:bg-eu-deep"
        >
          {status === "loading" ? <Loader2 className="animate-spin" /> : cta}
          {status !== "loading" && <ArrowRight data-icon="inline-end" />}
        </Button>
      </div>
      <p
        id={`nl-msg-${variant}`}
        role="status"
        aria-live="polite"
        className={cn(
          "mt-2 min-h-5 text-sm",
          status === "error" ? (variant === "dark" ? "text-red-300" : "text-red-600") : variant === "dark" ? "text-white/75" : "text-muted-foreground",
        )}
      >
        {message}
      </p>
    </form>
  );
}
