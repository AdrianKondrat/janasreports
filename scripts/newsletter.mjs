#!/usr/bin/env node
/**
 * Announces newly published interviews to the MailerLite newsletter list.
 *
 * Runs in GitHub Actions (.github/workflows/newsletter.yml) after every push that touches
 * src/content/interviews/ (i.e. every Pages CMS save). For each interview that BECAME public in
 * that push (new file, or draft -> published, or a new language added) it:
 *   1. waits until the live site serves the interview (reads <SITE_URL>/interviews.json),
 *   2. builds an email from the CMS content (title, photo, summary, link),
 *   3. creates a MailerLite campaign for the matching language group,
 *   4. sends it (NEWSLETTER_MODE=send) or leaves it as a draft to review (NEWSLETTER_MODE=draft).
 *
 * Safe to re-run: a campaign named "Interview · <id> · <lang>" is never created twice.
 * Plain edits of already published interviews do not trigger anything.
 *
 * Env: see the README ("Newsletter automation"). DRY_RUN=1 prints everything and calls no API.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { parse } from "yaml";

const env = (k, d = "") => (process.env[k] ?? "").trim() || d;
const SITE_URL = env("SITE_URL", "https://janasreports.eu").replace(/\/$/, "");
const API = "https://connect.mailerlite.com/api";
const API_KEY = env("MAILERLITE_API_KEY");
const DRY = env("DRY_RUN") === "1";
const MODE = env("NEWSLETTER_MODE", "draft"); // "draft" | "send"
const WAIT_MINUTES = Number(env("WAIT_MINUTES", "25"));
const DIR = "src/content/interviews";
const LANGS = ["pl", "en"];
const FROM_EMAIL = env("NEWSLETTER_FROM_EMAIL");
const FROM_NAME = env("NEWSLETTER_FROM_NAME", "Jakub Janas | Janas Reports EU");
const GROUP_NAMES = {
  pl: env("NEWSLETTER_GROUP_PL", "Newsletter PL"),
  en: env("NEWSLETTER_GROUP_EN", "Newsletter EN"),
};

const log = (...a) => console.log(...a);
const notice = (m) => console.log(`::notice::${m}`);
const warn = (m) => console.log(`::warning::${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

// ---- 1. Which interviews just went public? ------------------------------------------------------

const isLive = (doc, lang) =>
  Boolean(doc) && doc.draft !== true && typeof doc.transcript?.[lang] === "string" && doc.transcript[lang].trim() !== "";

function showAt(sha, file) {
  try {
    return parse(git("show", `${sha}:${file}`)) ?? null;
  } catch {
    return null; // file did not exist at that commit
  }
}

function findCandidates() {
  const manual = env("INTERVIEW"); // workflow_dispatch: file name (with or without .yml) of one interview
  if (manual) {
    const file = `${DIR}/${basename(manual).replace(/\.ya?ml$/, "")}.yml`;
    const doc = parse(readFileSync(file, "utf8"));
    return LANGS.filter((l) => isLive(doc, l)).map((lang) => ({ file, doc, lang }));
  }

  const before = env("BEFORE_SHA");
  const after = env("AFTER_SHA", "HEAD");
  if (!before || /^0+$/.test(before)) {
    notice("No previous commit to compare with; nothing to announce.");
    return [];
  }
  let files;
  try {
    files = git("diff", "--name-only", "--diff-filter=AM", before, after, "--", `${DIR}/*.yml`).split("\n").filter(Boolean);
  } catch {
    warn(`Could not diff ${before}..${after}; nothing announced.`);
    return [];
  }
  const out = [];
  for (const file of files) {
    const now = showAt(after, file);
    const prev = showAt(before, file);
    for (const lang of LANGS) {
      if (isLive(now, lang) && !isLive(prev, lang)) out.push({ file, doc: now, lang });
    }
  }
  return out;
}

// ---- 2. Wait for the live site, read its feed ---------------------------------------------------

async function fetchFeed() {
  const res = await fetch(`${SITE_URL}/interviews.json?t=${Date.now()}`, { headers: { "cache-control": "no-cache" } });
  if (!res.ok) throw new Error(`feed HTTP ${res.status}`);
  return res.json();
}

const norm = (s) => String(s ?? "").trim().toLowerCase();

async function waitForLive({ doc, lang }) {
  const date = new Date(doc.date).toISOString().slice(0, 10);
  const deadline = Date.now() + WAIT_MINUTES * 60_000;
  let last = "";
  for (;;) {
    try {
      const feed = await fetchFeed();
      const hit = feed.interviews.find(
        (i) => norm(i.interviewee) === norm(doc.interviewee) && i.date === date && i.languages?.[lang],
      );
      if (hit) {
        const page = await fetch(`${SITE_URL}${new URL(hit.languages[lang].url).pathname}`);
        if (page.ok) return { entry: hit, version: hit.languages[lang] };
        last = `page HTTP ${page.status}`;
      } else last = "not in feed yet";
    } catch (e) {
      last = String(e.message ?? e);
    }
    if (Date.now() > deadline) throw new Error(`Interview not live after ${WAIT_MINUTES} min (${last}).`);
    log(`  waiting for deploy… (${last})`);
    await sleep(20_000);
  }
}

// ---- 3. Email -----------------------------------------------------------------------------------

const esc = (t) =>
  String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const COPY = {
  pl: {
    kicker: "Nowy wywiad",
    cta: "Czytaj wywiad",
    by: "Rozmawia",
    why: "Otrzymujesz tę wiadomość, bo zapisałeś(-aś) się do newslettera Janas Reports EU.",
    unsub: "Wypisz się",
    tagline: "Przebijanie brukselskiej bańki",
    locale: "pl-PL",
  },
  en: {
    kicker: "New interview",
    cta: "Read the interview",
    by: "Interviewed by",
    why: "You are receiving this because you subscribed to the Janas Reports EU newsletter.",
    unsub: "Unsubscribe",
    tagline: "Piercing the Brussels bubble",
    locale: "en-GB",
  },
};

function buildEmail({ doc, lang, entry, version }) {
  const c = COPY[lang];
  const trim = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s ?? "");
  const url = version.url;
  const who = [entry.interviewee, entry.organization].filter(Boolean).join(", ");
  const date = new Intl.DateTimeFormat(c.locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(entry.date));
  const photo = entry.photo
    ? `<tr><td style="padding:0"><a href="${esc(url)}"><img src="${esc(entry.photo)}" width="600" alt="${esc(doc.photo_alt?.[lang] ?? entry.interviewee)}" style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></td></tr>`
    : "";
  const summary = version.summary
    ? `<p style="margin:16px 0 0;font:19px/1.5 Georgia,'Times New Roman',serif;color:#33363b">${esc(version.summary)}</p>`
    : "";
  const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(version.title)}</title></head>
<body style="margin:0;padding:0;background:#eceef1">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(trim(version.summary ?? who, 140))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eceef1"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff">
<tr><td style="background:#111214;padding:18px 28px"><a href="${SITE_URL}" style="text-decoration:none;color:#ffffff;font:bold 22px Georgia,'Times New Roman',serif;letter-spacing:.5px;text-transform:uppercase">Janas Reports <span style="color:#2a8fd0">EU</span></a><div style="margin-top:4px;font:11px Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#2a8fd0">${esc(c.tagline)}</div></td></tr>
${photo}
<tr><td style="padding:28px 28px 8px">
<div style="font:bold 12px Arial,sans-serif;letter-spacing:1.4px;text-transform:uppercase;color:#2a8fd0">${esc(c.kicker)}</div>
<h1 style="margin:10px 0 0;font:bold 28px/1.2 Georgia,'Times New Roman',serif;color:#111214"><a href="${esc(url)}" style="color:#111214;text-decoration:none">${esc(version.title)}</a></h1>
<p style="margin:12px 0 0;font:14px/1.4 Arial,sans-serif;color:#5b5f66">${esc(who)} · ${esc(date)}</p>
${summary}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 12px"><tr><td style="background:#111214;border-radius:5px"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;font:bold 16px Arial,sans-serif;color:#ffffff;text-decoration:none">${esc(c.cta)} →</a></td></tr></table>
</td></tr>
<tr><td style="padding:20px 28px 28px;border-top:1px solid #e1e3e7;font:12px/1.5 Arial,sans-serif;color:#80848b">${esc(c.why)}<br><a href="{$unsubscribe}" style="color:#80848b">${esc(c.unsub)}</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: trim(version.title, 150), html };
}

// ---- 4. MailerLite ------------------------------------------------------------------------------

async function ml(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`MailerLite ${method} ${path} → ${res.status}: ${text.slice(0, 600)}`);
  return json;
}

async function listAll(path) {
  const rows = [];
  for (let page = 1; page <= 50; page++) {
    const { data = [], meta } = await ml("GET", `${path}${path.includes("?") ? "&" : "?"}limit=100&page=${page}`);
    rows.push(...data);
    if (!meta || page >= meta.last_page || data.length === 0) break;
  }
  return rows;
}

async function findGroup(lang) {
  const name = GROUP_NAMES[lang];
  const groups = await listAll(`/groups?filter[name]=${encodeURIComponent(name)}`);
  return groups.find((g) => norm(g.name) === norm(name));
}

// ---- main ---------------------------------------------------------------------------------------

async function main() {
  if (!DRY && (!API_KEY || !FROM_EMAIL)) {
    throw new Error("MAILERLITE_API_KEY (secret) and NEWSLETTER_FROM_EMAIL (variable) must be set.");
  }
  if (!["draft", "send"].includes(MODE)) throw new Error(`NEWSLETTER_MODE must be "draft" or "send", got "${MODE}".`);

  const candidates = findCandidates();
  if (!candidates.length) {
    notice("No interview became public in this push. Nothing to send.");
    return;
  }
  log(`${candidates.length} announcement(s) to prepare (mode: ${DRY ? "dry-run" : MODE}).`);

  const existing = DRY ? [] : await listAll("/campaigns");
  const summary = [];
  let failed = 0;

  for (const cand of candidates) {
    const label = `${basename(cand.file, ".yml")} [${cand.lang}]`;
    try {
      log(`\n• ${label}`);
      const live = await waitForLive(cand);
      const name = `Interview · ${live.entry.id} · ${cand.lang}`;
      if (existing.some((c) => c.name === name)) {
        log("  already announced, skipping");
        summary.push(`⏭ ${label}: already announced`);
        continue;
      }
      const { subject, html } = buildEmail({ ...cand, ...live });

      if (DRY) {
        mkdirSync("newsletter-preview", { recursive: true });
        const out = join("newsletter-preview", `${live.entry.id}.${cand.lang}.html`);
        writeFileSync(out, html);
        log(`  subject: ${subject}\n  preview written to ${out}`);
        summary.push(`🧪 ${label}: dry run`);
        continue;
      }

      const group = await findGroup(cand.lang);
      if (!group) {
        const msg = `MailerLite group "${GROUP_NAMES[cand.lang]}" not found`;
        if (cand.lang === "en") {
          warn(`${msg}; skipping the English email.`);
          summary.push(`⏭ ${label}: no EN group`);
          continue;
        }
        throw new Error(msg);
      }

      const created = await ml("POST", "/campaigns", {
        name,
        type: "regular",
        groups: [String(group.id)],
        emails: [{ subject, from_name: FROM_NAME, from: FROM_EMAIL, content: html }],
      });
      const id = created.data.id;
      if (MODE === "send") {
        await ml("POST", `/campaigns/${id}/schedule`, { delivery: "instant" });
        summary.push(`✅ ${label}: sent to "${group.name}"`);
      } else {
        summary.push(`📝 ${label}: draft created for "${group.name}" (review & send in MailerLite)`);
      }
    } catch (e) {
      failed++;
      console.log(`::error::${label}: ${e.message}`);
      summary.push(`❌ ${label}: ${e.message}`);
    }
  }

  const md = `### Newsletter\n\n${summary.map((s) => `- ${s}`).join("\n")}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, md, { flag: "a" });
  log(`\n${md}`);
  if (failed) process.exit(1);
}

main().catch((e) => {
  console.log(`::error::${e.message}`);
  process.exit(1);
});
