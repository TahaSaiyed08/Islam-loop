import type { Metadata, Viewport } from "next";

import { ExitModal } from "@/components/modals/exit-modal";
import { PracticeModal } from "@/components/modals/practice-modal";
import { ProgressInit } from "@/components/progress-init";
import { ThemeInit } from "@/components/theme-toggle";
import { getCatalog } from "@/lib/catalog";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  canonicalPath,
  canonicalUrl,
  siteUrl,
  withBasePath,
} from "@/lib/site";

import "@fontsource-variable/nunito";

import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem("the-roadmap-theme");var d=m==="dark"||(m==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}}catch(e){}})();`;

const ogImageUrl = `${siteUrl()}${withBasePath("/opengraph-image")}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${SITE_NAME}: learn Islam through short, sourced lessons`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: canonicalPath("/"),
  },
  icons: {
    icon: withBasePath("/icon.svg"),
    apple: [
      {
        url: withBasePath("/apple-icon"),
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_TAGLINE,
    url: canonicalUrl("/"),
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_TAGLINE,
    images: [ogImageUrl],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f4a4d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const catalog = getCatalog();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        url: canonicalUrl("/"),
        inLanguage: "en",
      },
      {
        "@type": "Course",
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        url: canonicalUrl("/learn"),
        inLanguage: "en",
        isAccessibleForFree: true,
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: "online",
          courseWorkload: `${catalog.lessons.length} short sourced lessons across ${catalog.tiers.length} tiers`,
        },
        provider: {
          "@type": "Organization",
          name: SITE_NAME,
          url: canonicalUrl("/"),
        },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeInit />
        <ProgressInit />
        <ExitModal />
        <PracticeModal />
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
