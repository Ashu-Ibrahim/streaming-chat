// lib/tools/fetch-meta-tags.ts
//
// ============================================
// TOOL: fetchMetaTags
// ============================================
// Ye tool kisi bhi website ka URL leta hai aur uske
// SEO-relevant meta tags (title, description, OG image) nikaal ke deta hai.
//
// Real-world use case: FE2 capstone mein website audit ke liye
// "is site ka SEO kaisa hai" jaanne ka pehla step yehi hota hai.

import { z } from 'zod';

// -------- Input Schema --------
// Ye define karta hai AI model ko is tool ko call karne ke liye
// kaunsa data dena hoga. describe() ka text seedha model ko
// guidance deta hai ke field mein kya expect karna hai.
export const fetchMetaTagsSchema = z.object({
  url: z
    .string()
    .describe('The full website URL to analyze, including https:// (e.g. https://example.com)'),
});

// -------- Output Shape --------
// Ye batata hai success hone par kya wapas milega
export type MetaTagsResult = {
  url: string;
  title: string | null;
  description: string | null;
  ogImage: string | null;
  favicon: string | null;
};

// -------- Execute Function --------
// Yehi asal kaam karta hai: website fetch karta hai aur
// uske <head> se meta tags nikaalta hai (regex se — lightweight, koi extra library nahi chahiye)
export async function fetchMetaTags(input: { url: string }): Promise<MetaTagsResult> {
  const { url } = input;

  // Basic URL validation — agar galat URL ho to yahin fail ho jayega
  // (isse hum "output-error" state test kar sakte hain)
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(`"${url}" is not a valid URL. Include the protocol, e.g. https://example.com`);
  }

  // Website ka HTML fetch karo (5 second timeout — hang na ho)
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  let html: string;
  try {
    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MetaTagBot/1.0)' },
    });

    if (!response.ok) {
      throw new Error(`Site responded with status ${response.status}`);
    }

    html = await response.text();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out — the site took too long to respond.');
    }
    throw new Error(
      err instanceof Error ? err.message : 'Could not reach that website.'
    );
  } finally {
    clearTimeout(timeout);
  }

  // Simple regex-based extraction — production mein cheerio use karte,
  // lekin ye lightweight aur dependency-free hai
  const getMeta = (pattern: RegExp) => {
    const match = html.match(pattern);
    return match ? match[1].trim() : null;
  };

  const title = getMeta(/<title[^>]*>([^<]*)<\/title>/i);
  const description = getMeta(
    /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i
  );
  const ogImage = getMeta(
    /<meta\s+property=["']og:image["']\s+content=["']([^"']*)["']/i
  );
  const favicon = getMeta(
    /<link\s+rel=["'](?:shortcut )?icon["']\s+href=["']([^"']*)["']/i
  );

  return {
    url: parsedUrl.toString(),
    title,
    description,
    ogImage: ogImage ? new URL(ogImage, parsedUrl).toString() : null,
    favicon: favicon ? new URL(favicon, parsedUrl).toString() : null,
  };
}