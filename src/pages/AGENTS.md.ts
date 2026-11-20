import type { APIRoute } from "astro";
import { getAiCatalog, renderAgentsMd } from "@/utils/ai-export";

export const GET: APIRoute = async () => {
  const catalog = await getAiCatalog();

  return new Response(renderAgentsMd(catalog), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
};
