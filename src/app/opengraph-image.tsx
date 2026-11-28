import { ImageResponse } from "next/og";
import { renderMandelbrotDataUrl } from "./og-dynamics";
import { SITE_NAME } from "./site";

export const alt = "CompDynam — 複素関数の反復計算を可視化するWebアプリケーション";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const FRACTAL_SIZE = 420;

export default function OpenGraphImage() {
  const fractalSrc = renderMandelbrotDataUrl({
    size: FRACTAL_SIZE,
    iterations: 50,
    origin: { x: -0.55, y: 0 },
    radius: 1.4,
  });

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        backgroundColor: "#000000",
        color: "#ffffff",
        fontFamily: "monospace",
        padding: "56px 76px",
        justifyContent: "space-between",
        alignItems: "center",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "24px",
          left: "24px",
          right: "24px",
          bottom: "24px",
          border: "2px solid rgba(255, 255, 255, 0.22)",
          display: "flex",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: "468px",
          width: "520px",
          paddingTop: "12px",
          paddingBottom: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            marginTop: "96px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "88px",
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1,
            }}
          >
            {SITE_NAME}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              letterSpacing: "0.06em",
              color: "rgba(255, 255, 255, 0.72)",
            }}
          >
            Complex Dynamics Visualizer
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: "22px",
            color: "rgba(255, 255, 255, 0.5)",
            letterSpacing: "0.04em",
          }}
        >
          compdynam.tomoq.net
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "20px",
          width: "460px",
        }}
      >
        <img
          src={fractalSrc}
          width={FRACTAL_SIZE}
          height={FRACTAL_SIZE}
          alt="Mandelbrot set rendered with CompDynam HSV domain coloring"
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            fontSize: "24px",
            color: "rgba(255, 255, 255, 0.88)",
            letterSpacing: "0.03em",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <span>z</span>
            <span
              style={{
                fontSize: "15px",
                marginLeft: "1px",
                transform: "translateY(6px)",
              }}
            >
              0
            </span>
            <span style={{ marginLeft: "8px" }}>= 0</span>
          </div>
          <span style={{ color: "rgba(255, 255, 255, 0.35)" }}>·</span>
          <div style={{ display: "flex", alignItems: "center" }}>
            <span>f(z) = z</span>
            <span
              style={{
                fontSize: "15px",
                marginLeft: "1px",
                transform: "translateY(-9px)",
              }}
            >
              2
            </span>
            <span style={{ marginLeft: "8px" }}>+ c</span>
          </div>
        </div>
      </div>
    </div>,
    { ...size },
  );
}
