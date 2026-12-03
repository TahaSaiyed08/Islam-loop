import Link from "next/link";

import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

// Ported from sanidhyy/duolingo-clone (MIT). Login and the GitHub icon are gone;
// the right side links to Sources, About, and theme toggle.
export const Header = () => {
  return (
    <header className="h-20 w-full border-b-2 border-swan bg-background px-4">
      <div className="mx-auto flex h-full items-center justify-between lg:max-w-screen-lg">
        <Link
          href="/"
          prefetch
          className="flex items-center gap-x-3 pl-0 sm:pl-4"
        >
          <LogoMark className="size-10 shrink-0" />

          <span className="whitespace-nowrap text-xl font-extrabold tracking-wide text-primary sm:text-2xl">
            {SITE_NAME}
          </span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-x-1 sm:gap-x-3">
          <Button
            variant="ghost"
            asChild
            className="hidden sm:inline-flex"
          >
            <Link href="/sources">Sources</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/about">About</Link>
          </Button>
          <ThemeToggle compact />
        </nav>
      </div>
    </header>
  );
};
