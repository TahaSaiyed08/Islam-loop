import Link from "next/link";

import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { BASE_REPO_URL, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

import { SidebarItem } from "./sidebar-item";

type SidebarProps = {
  className?: string;
};

export const Sidebar = ({ className }: SidebarProps) => {
  return (
    <div
      className={cn(
        "left-0 top-0 flex h-full flex-col border-r-2 border-swan bg-background px-4 lg:fixed lg:w-[256px]",
        className
      )}
    >
      <Link href="/learn" prefetch>
        <div className="flex items-center gap-x-3 pb-5 pl-4 pt-6">
          <LogoMark className="size-10" />

          <span className="text-xl font-extrabold tracking-wide text-primary">
            {SITE_NAME}
          </span>
        </div>
      </Link>

      <nav
        aria-label="Main"
        className="flex flex-1 flex-col gap-y-1.5 overflow-y-auto"
      >
        <SidebarItem label="Learn" href="/learn" icon="route" />
        <SidebarItem label="Review" href="/review" icon="review" />
        <SidebarItem label="Glossary" href="/glossary" icon="glossary" />
        <SidebarItem label="Find my level" href="/placement" icon="compass" />
        <SidebarItem label="Sources" href="/sources" icon="library" />
        <SidebarItem label="About" href="/about" icon="info" />
        <SidebarItem label="Settings" href="/settings" icon="settings" />
      </nav>

      <div className="mb-2 border-t-2 border-swan pt-3">
        <ThemeToggle />
      </div>

      <div className="space-y-1 p-4 pt-1 text-sm text-wolf">
        <p>Free and non-commercial</p>
        <p>
          Based on{" "}
          <a
            href={BASE_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            sanidhyy/duolingo-clone
          </a>{" "}
          (MIT)
        </p>
      </div>
    </div>
  );
};
