import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function LearningIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#e65a2c",
        color: "#fff",
        fontSize: 320,
        fontWeight: 700,
        borderRadius: 110,
      }}
    >
      W
    </div>,
    size,
  );
}
