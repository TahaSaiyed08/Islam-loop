import { ImageResponse } from "next/og";

import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const dynamic = "force-static";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        backgroundColor: "#0f4a4d",
        color: "#faf8f3",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "24px",
        }}
      >
        <svg
          width="76"
          height="76"
          viewBox="0 0 32 32"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="32" height="32" rx="9" fill="#075a5d" />
          <path
            d="M9 25c0-6 14-4 14-10S9 11 9 7"
            fill="none"
            stroke="#e9b765"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="9" cy="7" r="2.6" fill="#faf8f3" />
        </svg>
        <span
          style={{
            fontSize: "40px",
            fontWeight: 800,
            letterSpacing: "-0.02em",
            color: "#faf8f3",
          }}
        >
          {SITE_NAME}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          maxWidth: "960px",
        }}
      >
        <div
          style={{
            fontSize: "52px",
            fontWeight: 800,
            lineHeight: 1.15,
            color: "#ffffff",
          }}
        >
          {SITE_TAGLINE}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "12px 24px",
            borderRadius: "999px",
            backgroundColor: "#e9b765",
            color: "#2b1d00",
            fontSize: "26px",
            fontWeight: 700,
          }}
        >
          Free · Ad-free · Sourced
        </div>
        <span
          style={{
            fontSize: "24px",
            fontWeight: 600,
            color: "#d7f5f3",
          }}
        >
          Short, word-for-word verified lessons
        </span>
      </div>
    </div>,
    {
      ...size,
    }
  );
}
