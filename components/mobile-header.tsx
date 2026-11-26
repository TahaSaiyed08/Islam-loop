import { SITE_NAME } from "@/lib/site";

import { MobileSidebar } from "./mobile-sidebar";
import { MobileStats } from "./mobile-stats";

// Ported from sanidhyy/duolingo-clone (MIT): fixed 58px bar below lg with the
// sheet menu. White with stats, matched to Duolingo's mobile /learn top bar.
export const MobileHeader = () => {
  return (
    <nav
      aria-label="Menu bar"
      className="fixed top-0 z-50 flex h-[58px] w-full items-center gap-x-3 border-b-2 border-swan bg-white px-3 lg:hidden"
    >
      <MobileSidebar />
      <span className="font-extrabold tracking-wide text-brand">
        {SITE_NAME}
      </span>
      <MobileStats />
    </nav>
  );
};
