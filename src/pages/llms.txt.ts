import type { APIRoute } from "astro";
import { getAiCatalog, renderLlmsTxt } from "@/utils/ai-export";

export const GET: APIRoute = async () => {
  const catalog = await getAiCatalog();

  return new Response(renderLlmsTxt(catalog), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
