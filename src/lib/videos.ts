import type { ImageMetadata } from "astro";
import { videos } from "@/data/content";

const covers = import.meta.glob<{ default: ImageMetadata }>("/src/assets/videos/*.jpg", { eager: true });

/** Videos with their local cover image, matched by TikTok video id (file name = id.jpg). */
export const videoCards = videos.map((v) => {
  const id = v.url.split("/video/")[1];
  return { ...v, id, cover: covers[`/src/assets/videos/${id}.jpg`]?.default };
});

export const videosPath = (lang: "pl" | "en") => (lang === "pl" ? "/wideo/" : "/en/videos/");
