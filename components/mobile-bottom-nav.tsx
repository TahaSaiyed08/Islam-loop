"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_ICONS } from "@/components/nav-icons";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/learn", label: "Learn", icon: NAV_ICONS.route },
  { href: "/review", label: "Review", icon: NAV_ICONS.review },
  { href: "/glossary", label: "Glossary", icon: NAV_ICONS.glossary },
  { href: "/sources", label: "Sources", icon: NAV_ICONS.library },
  { href: "/settings", label: "Settings", icon: NAV_ICONS.settings },
] as const;

export const MobileBottomNav = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-50 flex h-[82px] items-center justify-around border-t-2 border-swan bg-background px-1.5 lg:hidden"
    >
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 py-1.5 text-[10px] font-extrabold uppercase tracking-normal sm:text-[11px] sm:tracking-wide [&_svg]:size-6 sm:[&_svg]:size-7",
              active
                ? "border-brand-line bg-brand-soft text-primary"
                : "border-transparent text-wolf hover:bg-polar"
            )}
          >
            <Icon />
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
};
