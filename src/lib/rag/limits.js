/**
 * Best-effort abuse limits kept in Worker memory (per isolate, so they reset on deploy/restart and are not shared
 * between isolates). This is a first line of defence only: before launch also add a Cloudflare Rate Limiting rule on
 * /api/chat and Turnstile (see docs/chatbot-plan.md section 7), and give the OpenRouter key a hard credit limit.
 */
const perIp = new Map(); // ip -> timestamps (ms)
let day = { key: "", count: 0 };

export function checkLimits(ip, { perMinute = 5, perHour = 30, perDay = 2000 } = {}) {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (day.key !== today) day = { key: today, count: 0 };
  if (day.count >= perDay) return { ok: false, retryAfter: 3600, reason: "daily" };

  const stamps = (perIp.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  const lastMinute = stamps.filter((t) => now - t < 60_000);
  if (lastMinute.length >= perMinute) return { ok: false, retryAfter: Math.ceil((60_000 - (now - lastMinute[0])) / 1000), reason: "minute" };
  if (stamps.length >= perHour) return { ok: false, retryAfter: Math.ceil((3_600_000 - (now - stamps[0])) / 1000), reason: "hour" };

  stamps.push(now);
  perIp.set(ip, stamps);
  day.count++;
  if (perIp.size > 5000) for (const [k, v] of perIp) if (!v.some((t) => now - t < 3_600_000)) perIp.delete(k);
  return { ok: true };
}
