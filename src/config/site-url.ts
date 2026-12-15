/**
 * The public URL of the site, used for link previews, robots and sitemap.
 * Set NEXT_PUBLIC_SITE_URL once you have a domain; on Vercel the production
 * URL is used automatically until then.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
