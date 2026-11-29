import type { Metadata, ResolvingMetadata } from "next";

import { SettingsPanel } from "@/components/settings-panel";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

const SETTINGS_TITLE = "Settings";
const SETTINGS_DESCRIPTION =
  "Manage theme appearance, daily XP goals, local statistics, and browser-stored progress.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: SETTINGS_TITLE,
    description: SETTINGS_DESCRIPTION,
    alternates: { canonical: canonicalPath("/settings") },
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${SETTINGS_TITLE} · ${SITE_NAME}`,
      description: SETTINGS_DESCRIPTION,
      url: canonicalUrl("/settings"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${SETTINGS_TITLE} · ${SITE_NAME}`,
      description: SETTINGS_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

export default function SettingsPage() {
  return (
    <div className="px-6 pb-10">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold leading-tight">Settings</h1>
        <div className="mt-8">
          <SettingsPanel />
        </div>
      </div>
    </div>
  );
}
