import { forwardRef, type AnchorHTMLAttributes } from "react";
import { Link } from "react-router-dom";
import { crossSiteUrl, type SiteArea } from "./siteOrigins";

type CrossSiteLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  /** Path on the destination, e.g. "/signup". */
  to: string;
  /** Where the page lives: "app" (needs an account) or "public" (fasiti.io). */
  area: SiteArea;
};

/**
 * A link that may cross between fasiti.io and app.fasiti.io: a normal in-app
 * link when the page is on this address, a full page load when it is on the other.
 */
export const CrossSiteLink = forwardRef<HTMLAnchorElement, CrossSiteLinkProps>(function CrossSiteLink(
  { to, area, ...anchorProps },
  ref,
) {
  const href = crossSiteUrl(area, to);
  if (href === to) return <Link ref={ref} to={to} {...anchorProps} />;
  return <a ref={ref} href={href} {...anchorProps} />;
});
