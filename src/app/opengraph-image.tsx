import { ImageResponse } from "next/og";

export const alt = "Solène — Resort 2027 lookbook";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TONES = ["#e9dfd0", "#e6cdbd", "#d5d3d0", "#d3dee6", "#ece2bd"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "70px 80px",
          background: "#e9dfd0",
          color: "#1d1a17",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 6, textTransform: "uppercase", opacity: 0.6 }}>
          Resort 2027 lookbook
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 220, lineHeight: 1, letterSpacing: -6 }}>Solène</div>
          <div style={{ display: "flex", fontSize: 48, marginTop: 10, opacity: 0.75 }}>One wardrobe. Five moods.</div>
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          {TONES.map((t) => (
            <div key={t} style={{ display: "flex", width: 56, height: 56, borderRadius: 56, background: t, border: "3px solid #1d1a17" }} />
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
