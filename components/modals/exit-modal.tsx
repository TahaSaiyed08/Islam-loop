"use client";

import { useEffect, useRef } from "react";

import { usePathname, useRouter } from "next/navigation";

import { KidCompanion } from "@/components/kid-companion";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useHydrated } from "@/lib/use-hydrated";
import { useExitModal } from "@/store/use-exit-modal";

export const ExitModal = () => {
  const router = useRouter();
  const pathname = usePathname();
  const prevPath = useRef(pathname);
  const isClient = useHydrated();
  const { isOpen, close } = useExitModal();

  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname;
      close();
    }
  }, [pathname, close]);

  if (!isClient) return null;

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogContent className="max-w-[400px] rounded-[20px] p-8 sm:rounded-[20px]">
        <DialogHeader className="space-y-3">
          <div className="mb-2 flex w-full items-center justify-center">
            <KidCompanion mood="encouraging" className="size-24" />
          </div>

          <DialogTitle className="text-center text-[22px] font-extrabold leading-[28px] text-eel">
            Leave for now?
          </DialogTitle>

          <DialogDescription className="text-center text-base font-semibold text-wolf">
            Your answers here will be lost. Lessons you have finished stay
            finished.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2">
          <div className="flex w-full flex-col gap-y-3">
            <Button
              variant="secondary"
              className="w-full"
              size="lg"
              onClick={close}
            >
              Keep going
            </Button>

            <Button
              variant="dangerOutline"
              className="w-full"
              size="lg"
              onClick={() => {
                close();
                router.push("/learn");
              }}
            >
              Leave
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
