import type { APIRoute, GetStaticPaths } from "astro";
import { type AiPost, getAiPosts, renderPostMarkdown } from "@/utils/ai-export";

export const getStaticPaths = (async () => {
  const posts = await getAiPosts();

  return posts.map((post) => ({
    params: { slug: post.slug },
    props: { post },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const post = props.post as AiPost;

  return new Response(renderPostMarkdown(post), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
};
