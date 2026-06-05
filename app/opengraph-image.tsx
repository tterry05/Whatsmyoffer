import { ImageResponse } from "next/og";
import type { CSSProperties } from "react";

export const alt = "What's My Offer - Know the true value of every offer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const containerStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  width: "100%",
  height: "100%",
  padding: "64px",
  color: "#f5f2ea",
  backgroundColor: "#050507",
  backgroundImage:
    "radial-gradient(circle at 20% 10%, rgba(217,175,77,0.22), transparent 26%), radial-gradient(circle at 80% 18%, rgba(84,231,216,0.18), transparent 24%), linear-gradient(180deg, #07070b 0%, #050507 100%)",
  fontFamily: "Inter, sans-serif",
};

const cardStyle: CSSProperties = {
  borderRadius: "28px",
  border: "1px solid rgba(255,255,255,0.1)",
  background: "rgba(255,255,255,0.04)",
  backdropFilter: "blur(18px)",
};

export default function Image() {
  return new ImageResponse(
    (
    <div style={containerStyle}>
      <div style={{ display: "flex", alignItems: "center", gap: "18px", marginBottom: "36px" }}>
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "18px",
            background: "linear-gradient(135deg, #d9af4d, #f5d27d)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#050507",
            fontSize: "32px",
            fontWeight: 700,
          }}
        >
          $
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: "22px", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(245,242,234,0.72)" }}>
            What&apos;s My Offer
          </div>
          <div style={{ fontSize: "72px", fontWeight: 700, lineHeight: 0.95, letterSpacing: "-0.05em" }}>
            Know the true value of every offer.
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "28px", flex: 1 }}>
        <div style={{ ...cardStyle, display: "flex", flexDirection: "column", flex: 1, padding: "28px" }}>
          <div style={{ fontSize: "18px", color: "rgba(245,242,234,0.65)", marginBottom: "18px" }}>
            Adjusted Value, negotiation signals, and AI-ready exports for US job offers.
          </div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {["Current job baseline", "40+ offer fields", "Generative SEO ready"].map((chip) => (
              <div
                key={chip}
                style={{
                  padding: "10px 16px",
                  borderRadius: "999px",
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  fontSize: "16px",
                }}
              >
                {chip}
              </div>
            ))}
          </div>
        </div>

        <div style={{ ...cardStyle, display: "flex", flexDirection: "column", width: "420px", padding: "28px" }}>
          <div style={{ fontSize: "16px", textTransform: "uppercase", letterSpacing: "0.2em", color: "rgba(245,242,234,0.6)", marginBottom: "14px" }}>
            Persona map
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "250px",
              borderRadius: "24px",
              background:
                "radial-gradient(circle at 50% 50%, rgba(217,175,77,0.12), transparent 55%), linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
              border: "1px solid rgba(255,255,255,0.08)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: "18px",
                borderRadius: "18px",
                border: "1px dashed rgba(255,255,255,0.12)",
              }}
            />
            {[
              { top: "30px", left: "44px", label: "Marcus", color: "#d9af4d" },
              { top: "96px", left: "176px", label: "Priya", color: "#54e7d8" },
              { top: "140px", left: "84px", label: "Derek", color: "#f5d27d" },
            ].map((pin) => (
              <div key={pin.label} style={{ position: "absolute", top: pin.top, left: pin.left, display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "14px", height: "14px", borderRadius: "999px", background: pin.color, boxShadow: `0 0 0 10px ${pin.color}22` }} />
                <div style={{ fontSize: "18px", color: "rgba(245,242,234,0.86)" }}>{pin.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    ),
    {
      ...size,
    },
  );
}
