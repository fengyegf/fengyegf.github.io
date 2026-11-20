import type { APIRoute } from "astro";
import { getAiCatalog } from "@/utils/ai-export";

export const GET: APIRoute = async () => {
  const catalog = await getAiCatalog();

  return new Response(JSON.stringify(catalog, null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
