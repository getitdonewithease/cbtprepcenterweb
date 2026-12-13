/**
 * Fasiti lives on two addresses:
 * - the public site (landing page, demos) on fasiti.io
 * - everything that needs an account (sign-in included) on app.fasiti.io
 *
 * One build serves both, so the address is worked out in the browser, not at build
 * time. Anywhere else (localhost, Vercel previews) both areas share one address and
 * links stay relative.
 */

export type SiteArea = "app" | "public";

export const APP_ORIGIN = "https://app.fasiti.io";
export const PUBLIC_ORIGIN = "https://fasiti.io";

const APP_HOST = "app.fasiti.io";
const PUBLIC_HOSTS = ["fasiti.io", "www.fasiti.io"];

function currentHost(): string {
  return typeof window === "undefined" ? "" : window.location.hostname;
}

/**
 * The address for `path` in `area`: the full URL when it lives on the other
 * Fasiti address, otherwise `path` unchanged.
 */
export function crossSiteUrl(area: SiteArea, path: string, host: string = currentHost()): string {
  if (area === "app" && PUBLIC_HOSTS.includes(host)) return `${APP_ORIGIN}${path}`;
  if (area === "public" && host === APP_HOST) return `${PUBLIC_ORIGIN}${path}`;
  return path;
}
