import type { APIRoute } from 'astro'

const robotsTxt = `
User-agent: *
Allow: /

# AI-friendly plain-text index (no HTML scraping required)
# llms.txt: ${new URL('llms.txt', import.meta.env.SITE).href}
# Site catalog: ${new URL('ai/catalog.json', import.meta.env.SITE).href}

Sitemap: ${new URL('sitemap-index.xml', import.meta.env.SITE).href}
`.trim()

export const GET: APIRoute = () => {
  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
