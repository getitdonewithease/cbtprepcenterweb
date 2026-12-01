import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { useThemePreference } from "@/core/theme/useThemePreference";
import { textLink } from "@/features/practice";

/**
 * The plans and payment screens stand on their own (picked 2026-12-01): no sidebar or top bar,
 * so nothing pulls attention from the plans. A quiet way back, and the candidate's theme.
 */
const PlansShell = ({ title, children }: { title: string; children: ReactNode }) => {
  const { theme } = useThemePreference();
  return (
    <div className={cn("fasiti-theme min-h-dvh bg-background text-foreground", theme === "dark" && "dark")}>
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        <Link to="/dashboard" className={cn(textLink, "-ml-1 text-muted-foreground")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>
        <h1 className="sr-only">{title}</h1>
        {children}
      </main>
    </div>
  );
};

export default PlansShell;
