# Wortelemes

Katalog koleksi diecast dan ruang belajar bahasa Jepang privat untuk keluarga, dibangun dengan Next.js, Supabase, dan Cloudflare R2.

[Koleksi](https://collections.wortelemes.com) · [Belajar Jepang](https://collections.wortelemes.com/belajar) · [Admin belajar](https://collections.wortelemes.com/belajar/admin)

## Ruang belajar privat

Modul belajar bahasa Jepang untuk keluarga tersedia di `/belajar`, dengan pengelolaan modul, media, dan akun di `/belajar/admin`. Prioritas tampilan adalah HP. Materi memerlukan login individual; bahan asli tidak disimpan di folder publik.

Lihat [panduan implementasi dan konfigurasi produksi](docs/learning/README.md) dan [hasil pemeriksaan UI](docs/learning/UI_REVIEW.md).

<img src="docs/learning/mobile-preview.png" width="320" alt="Halaman login ruang belajar keluarga pada layar HP" />

[Catatan deployment dan verifikasi produksi](docs/learning/DEPLOYMENT.md).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
