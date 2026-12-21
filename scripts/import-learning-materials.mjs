import { promises as fs } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

// Imports only the client's media. The old HTML is read as text, never executed.
// All imported lessons start as drafts. Run while the dev server is stopped.
const source = path.resolve(
  process.argv[2] ||
    ".local/client-materials/extracted/Belajar Jepang/buku-minna-1",
);
const oldHtml = path.resolve(
  process.argv[3] || ".local/client-materials/old-html/belajar-jepang.html",
);
const output = path.resolve(".local/learning");
const original = await fs.readFile(oldHtml, "utf8");
const match = original.match(/const BUKU=\{[\s\S]*?\bcd:(\[[\d,\s]+\])/);
if (!match)
  throw new Error("Chapter/audio mapping is missing from the client archive.");
const starts = JSON.parse(match[1]);
if (starts.length !== 26)
  throw new Error(
    "Unexpected chapter count. Check the archive before importing.",
  );
let store = { modules: [], media: [] };
try {
  store = JSON.parse(
    await fs.readFile(path.join(output, "catalog.json"), "utf8"),
  );
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
await fs.mkdir(path.join(output, "media"), { recursive: true });
const incoming = [];
const timestamp = new Date().toISOString();
for (const [folder, extension, mimeType] of [
  ["audio", "mp3", "audio/mpeg"],
  ["video", "mp4", "video/mp4"],
]) {
  for (const filename of (await fs.readdir(path.join(source, folder)))
    .filter((file) => file.endsWith(`.${extension}`))
    .sort()) {
    incoming.push({
      id: `client-${folder}-${path.parse(filename).name}`,
      filename: `${folder}-${filename}`,
      mimeType,
      filePath: path.join(source, folder, filename),
    });
  }
}
for (const filename of ["buku-teks.pdf", "terjemahan.pdf"]) {
  incoming.push({
    id: `client-pdf-${path.parse(filename).name}`,
    filename,
    mimeType: "application/pdf",
    filePath: path.join(source, filename),
  });
}
const newMedia = [];
for (const media of incoming) {
  if (store.media.some((existing) => existing.id === media.id)) continue;
  const size = (await fs.stat(media.filePath)).size;
  newMedia.push({
    id: media.id,
    filename: media.filename,
    mimeType: media.mimeType,
    size,
    key: `learning/${media.id}`,
    status: "ready",
    createdAt: timestamp,
  });
}
if (
  [...store.media, ...newMedia].reduce((sum, media) => sum + media.size, 0) >
  1024 ** 3
)
  throw new Error("Import would exceed the 1 GB quota.");
for (const media of newMedia) {
  const sourceFile = incoming.find((item) => item.id === media.id).filePath;
  const destination = path.join(output, "media", media.id);
  try {
    await fs.link(sourceFile, destination);
  } catch (error) {
    if (error.code !== "EEXIST") await fs.copyFile(sourceFile, destination);
  }
}
store.media.push(...newMedia);
for (let chapter = 1; chapter <= 25; chapter++) {
  const id = `client-minna-${String(chapter).padStart(2, "0")}`;
  if (store.modules.some((existing) => existing.id === id)) continue;
  const audio = incoming.filter(
    (media) =>
      media.id.startsWith("client-audio-") &&
      Number(media.id.slice(-2)) >= starts[chapter - 1] &&
      Number(media.id.slice(-2)) < starts[chapter],
  );
  const video = incoming.find(
    (media) => media.id === `client-video-${String(chapter).padStart(2, "0")}`,
  );
  let seconds = 0;
  for (const media of [...audio, video].filter(Boolean)) {
    try {
      seconds += Number(
        execFileSync(
          "ffprobe",
          [
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            media.filePath,
          ],
          { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
        ).trim(),
      );
    } catch {
      /* Playback duration is optional; the editor's default estimate is used without ffprobe. */
    }
  }
  store.modules.push({
    id,
    title: `Minna no Nihongo — Bab ${String(chapter).padStart(2, "0")}`,
    summary: `Video percakapan dan ${audio.length} trek audio dari arsip materi keluarga.`,
    category: "Percakapan",
    level: "N5",
    content: "",
    order: chapter,
    durationMinutes: Math.max(1, Math.min(600, Math.ceil(seconds / 60) || 10)),
    published: false,
    mediaIds: [
      ...audio.map((media) => media.id),
      ...(video ? [video.id] : []),
      "client-pdf-buku-teks",
      "client-pdf-terjemahan",
    ],
    updatedAt: timestamp,
  });
}
await fs.writeFile(
  path.join(output, "catalog.json.tmp"),
  JSON.stringify(store, null, 2),
  "utf8",
);
await fs.rename(
  path.join(output, "catalog.json.tmp"),
  path.join(output, "catalog.json"),
);
console.log(
  `Imported ${newMedia.length} media files. Catalog: ${store.modules.length} lessons, ${store.media.length} media, ${(store.media.reduce((sum, media) => sum + media.size, 0) / 1024 ** 2).toFixed(1)} MB. Imported lessons are drafts.`,
);
