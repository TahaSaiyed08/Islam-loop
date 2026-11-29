import type { PropsWithChildren } from "react";

import { Footer } from "./footer";
import { Header } from "./header";

const MarketingLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-eel"
      >
        Skip to content
      </a>
      <Header />

      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center"
      >
        {children}
      </main>

      <Footer />
    </div>
  );
};

export default MarketingLayout;
