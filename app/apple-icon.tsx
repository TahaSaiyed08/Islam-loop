import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0f4a4d",
        borderRadius: "40px",
      }}
    >
      <svg
        width="136"
        height="136"
        viewBox="0 0 32 32"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M9 25c0-6 14-4 14-10S9 11 9 7"
          fill="none"
          stroke="#e9b765"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="9" cy="7" r="2.6" fill="#faf8f3" />
      </svg>
    </div>,
    {
      ...size,
    }
  );
}
