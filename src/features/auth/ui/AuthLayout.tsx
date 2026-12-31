import type { ReactNode } from "react";
import { CrossSiteLink } from "@/core/domains";
import { cn } from "@/core/ui/cn";
import BrandMark from "@/components/LandingPage/BrandMark";
import { CbtDemo } from "@/components/LandingPage/FeatureDemos";
import { FOCUS_RING } from "./authUi";

/**
 * Split auth layout on the design-system tokens (`fasiti-theme`), always light:
 * the theme choice belongs to the app (Settings > Appearance).
 * Desktop: a brand panel on the left, the form on the right.
 * Phones: a compact header with the mark, a one-line reminder of the product, and the form.
 */

interface AuthLayoutProps {
  children: ReactNode;
}

const AuthLayout = ({ children }: AuthLayoutProps) => {
  return (
    <div className="fasiti-theme grid min-h-screen bg-background text-foreground antialiased lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* ── Brand panel (desktop) ── */}
      <aside className="relative hidden overflow-hidden border-r bg-card p-12 text-foreground lg:flex lg:flex-col">
        <CrossSiteLink area="public" to="/" aria-label="Fasiti home" className="relative self-start rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <BrandMark />
        </CrossSiteLink>

        <div className="relative flex flex-1 flex-col justify-center py-12">
          <p className="max-w-md text-balance font-display text-3xl font-extrabold tracking-[-0.02em]">
            Practise UTME the way you&apos;ll sit it
          </p>
          <p className="mt-3 max-w-md text-pretty text-muted-foreground">
            Timed four-subject tests, an AI tutor to explain what you got wrong, and a clear next
            topic to study.
          </p>
          <div className="mt-8 max-w-md">
            <CbtDemo />
          </div>
        </div>

        <p className="relative text-sm text-muted-foreground">
          UTME practice is live. Post-UTME and more exams are coming soon.
        </p>
      </aside>

      {/* ── Form column ── */}
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center px-6 pt-6 sm:px-10">
          <CrossSiteLink area="public" to="/" aria-label="Fasiti home" className={cn("rounded-md lg:invisible", FOCUS_RING)}>
            <BrandMark />
          </CrossSiteLink>
        </header>
        <p className="px-6 pt-1 text-sm text-muted-foreground sm:px-10 lg:hidden">
          UTME practice with an AI tutor to explain what you got wrong.
        </p>

        <main className="flex flex-1 justify-center px-6 pb-10 pt-8 sm:px-10 lg:items-center lg:pt-0">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default AuthLayout;
