import { useEffect } from "react";
import BrandMark from "@/components/LandingPage/BrandMark";
import { getAccessToken } from "@/core/auth/tokenStorage";
import { CrossSiteLink } from "@/core/domains";
import { useThemePreference } from "@/core/theme/useThemePreference";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING, PRESSABLE, PRIMARY_ACTION } from "@/core/ui/styles";

/** An address with no page: back to the dashboard when signed in, otherwise to the home page. */
const NotFoundPage = () => {
  const isSignedIn = Boolean(getAccessToken());
  const { theme } = useThemePreference();

  useEffect(() => {
    const previous = document.title;
    document.title = "Page not found | Fasiti";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className={cn("fasiti-theme flex min-h-screen flex-col bg-background px-6 text-foreground antialiased sm:px-10", isSignedIn && theme === "dark" && "dark")}>
      <header className="pt-6">
        <BrandMark />
      </header>
      <main className="flex flex-1 flex-col items-start justify-center pb-24 sm:items-center sm:text-center">
        <h1 className="text-balance font-display text-3xl font-extrabold tracking-[-0.02em]">We can&apos;t find this page</h1>
        <p className="mt-3 max-w-md text-pretty text-muted-foreground">The link may be old, or the address may have a typo.</p>
        <CrossSiteLink
          area={isSignedIn ? "app" : "public"}
          to={isSignedIn ? "/dashboard" : "/"}
          className={cn("mt-8 inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold", PRIMARY_ACTION, PRESSABLE, FOCUS_RING)}
        >
          {isSignedIn ? "Go to dashboard" : "Go to home page"}
        </CrossSiteLink>
      </main>
    </div>
  );
};

export default NotFoundPage;
