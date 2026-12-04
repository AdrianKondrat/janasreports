import type { ImageMetadata } from "astro";
import { videos, instagramPosts } from "@/data/content";

const covers = import.meta.glob<{ default: ImageMetadata }>("/src/assets/videos/*.jpg", { eager: true });
const cover = (name: string) => covers[`/src/assets/videos/${name}.jpg`]?.default;

export type Platform = "instagram" | "tiktok";
export const platforms: Record<Platform, string> = { instagram: "Instagram", tiktok: "TikTok" };

export type SocialItem = {
  platform: Platform;
  /** "video" = TikTok video or Instagram reel; "post" = photo or carousel (no Play icon). */
  kind: "video" | "post";
  title: string;
  date: string;
  url: string;
  cover?: ImageMetadata;
};

const tiktok: SocialItem[] = videos.map((v) => ({
  platform: "tiktok",
  kind: "video",
  title: v.title,
  date: v.date,
  url: v.url,
  cover: cover(v.url.split("/video/")[1]),
}));

const instagram: SocialItem[] = instagramPosts.map((p) => ({
  platform: "instagram",
  kind: p.kind === "post" ? "post" : "video",
  title: p.title,
  date: p.date,
  url: p.url,
  cover: cover(`ig-${p.url.split("/p/")[1].replace(/\/$/, "")}`),
}));

/** All TikTok videos and Instagram posts/reels, newest first. */
export const socialItems: SocialItem[] = [...tiktok, ...instagram].sort((a, b) => b.date.localeCompare(a.date));

export const videosPath = (lang: "pl" | "en") => (lang === "pl" ? "/wideo/" : "/en/videos/");
