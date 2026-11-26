import { ThemeToggle } from "@/components/theme-toggle";
import { SITE_NAME } from "@/lib/site";

import { MobileSidebar } from "./mobile-sidebar";
import { MobileStats } from "./mobile-stats";

// Ported from sanidhyy/duolingo-clone (MIT): fixed 58px bar below lg with the
// sheet menu, theme toggle, and live stats.
export const MobileHeader = () => {
  return (
    <nav
      aria-label="Menu bar"
      className="fixed top-0 z-50 flex h-[58px] w-full items-center gap-x-2 border-b-2 border-swan bg-background px-3 lg:hidden"
    >
      <MobileSidebar />
      <span className="font-extrabold tracking-wide text-primary">
        {SITE_NAME}
      </span>
      <MobileStats />
      <ThemeToggle compact />
    </nav>
  );
};
