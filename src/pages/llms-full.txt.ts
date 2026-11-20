import type { APIRoute } from "astro";
import { getAiCatalog, getAiPosts, renderLlmsFullTxt } from "@/utils/ai-export";

export const GET: APIRoute = async () => {
  const [catalog, posts] = await Promise.all([getAiCatalog(), getAiPosts()]);

  return new Response(renderLlmsFullTxt(catalog, posts), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
