"use client";

import { useEffect, useRef, useState } from "react";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { Sidebar } from "./sidebar";

export const MobileSidebar = () => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname;
      setOpen(false);
    }
  }, [pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="-ml-2.5 flex size-11 items-center justify-center rounded-md"
      >
        <Menu className="text-wolf" />
      </SheetTrigger>

      <SheetContent
        className="z-[100] p-0"
        side="left"
        onClick={(e) => {
          if ((e.target as HTMLElement | null)?.closest("a")) {
            setOpen(false);
          }
        }}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <Sidebar />
      </SheetContent>
    </Sheet>
  );
};
