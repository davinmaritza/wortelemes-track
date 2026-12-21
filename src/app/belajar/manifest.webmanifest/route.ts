export function GET() {
  return Response.json(
    {
      id: "/belajar",
      name: "Wortelemes — Belajar Jepang",
      short_name: "Belajar Jepang",
      description: "Ruang belajar bahasa Jepang bersama keluarga.",
      lang: "id",
      start_url: "/belajar",
      scope: "/belajar",
      display: "standalone",
      background_color: "#f8f9f7",
      theme_color: "#f8f9f7",
      icons: [
        {
          src: "/belajar/icon",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
