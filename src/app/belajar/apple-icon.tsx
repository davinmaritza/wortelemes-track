import { ImageResponse } from "next/og";

export const contentType = "image/png";
export const size = { width: 180, height: 180 };

export default function LearningAppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#b7431e",
        color: "#fff",
        fontSize: 110,
        fontWeight: 700,
        borderRadius: 36,
      }}
    >
      W
    </div>,
    size,
  );
}
