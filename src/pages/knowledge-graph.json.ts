import type { APIRoute } from "astro";
import graph from "@/generated/graph.json";

/** Static copy of the precomputed knowledge graph, fetched lazily by the /wiedza/ and /en/knowledge/ pages. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(graph), { headers: { "content-type": "application/json; charset=utf-8" } });
