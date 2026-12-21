import test from "node:test";
import assert from "node:assert/strict";
import {
  assertStorageAvailable,
  isLearningId,
  MAX_MEDIA_SIZE,
  parseMediaRange,
  STORAGE_QUOTA,
  storageUsage,
  validateLesson,
  validateUpload,
} from "../src/lib/learning/validation.ts";

const lesson = {
  id: "lesson-1",
  title: "はじめまして",
  summary: "",
  content: "Perkenalan",
  category: "Dasar",
  level: "Pemula",
  order: 1,
  durationMinutes: 10,
  published: true,
  mediaIds: [],
};

test("published lessons require real content or an attached media ID", () => {
  assert.throws(
    () => validateLesson({ ...lesson, content: "" }),
    /Tambahkan isi/,
  );
  assert.doesNotThrow(() =>
    validateLesson({ ...lesson, published: false, content: "" }),
  );
  assert.doesNotThrow(() =>
    validateLesson({ ...lesson, content: "", mediaIds: ["media-1"] }),
  );
});

test("lesson validation rejects invalid categories, status, IDs and duplicate media", () => {
  assert.throws(() => validateLesson({ ...lesson, category: "invalid" }));
  assert.throws(() => validateLesson({ ...lesson, published: "true" }));
  assert.throws(() => validateLesson({ ...lesson, mediaIds: ["../file"] }));
  assert.deepEqual(
    validateLesson({ ...lesson, mediaIds: ["m-1", "m-1"] }).mediaIds,
    ["m-1"],
  );
  assert.equal(validateLesson(lesson).title, "はじめまして");
});

test("uploads validate extension against MIME type and enforce size limits", () => {
  assert.doesNotThrow(() =>
    validateUpload({
      filename: "percakapan.m4a",
      mimeType: "audio/mp4",
      size: 128,
    }),
  );
  assert.throws(() =>
    validateUpload({
      filename: "script.html",
      mimeType: "audio/mpeg",
      size: 128,
    }),
  );
  assert.throws(() =>
    validateUpload({
      filename: "video.mp4",
      mimeType: "video/mp4",
      size: MAX_MEDIA_SIZE + 1,
    }),
  );
  assert.throws(() =>
    validateUpload({ filename: "audio.mp3", mimeType: "audio/mpeg", size: 0 }),
  );
});

test("pending uploads and unfinished deletions retain their quota reservation", () => {
  const media = [
    { size: 300, status: "ready" },
    { size: 200, status: "pending" },
    { size: 100, status: "deleting" },
  ];
  assert.deepEqual(storageUsage(media), {
    used: 300,
    reserved: 300,
    quota: STORAGE_QUOTA,
  });
  assert.doesNotThrow(() => assertStorageAvailable(media, STORAGE_QUOTA - 600));
  assert.throws(
    () => assertStorageAvailable(media, STORAGE_QUOTA - 599),
    /penuh/,
  );
});

test("byte ranges support iOS media probes, open ranges and suffix ranges", () => {
  assert.deepEqual(parseMediaRange("bytes=0-1", 100), { start: 0, end: 1 });
  assert.deepEqual(parseMediaRange("bytes=20-", 100), { start: 20, end: 99 });
  assert.deepEqual(parseMediaRange("bytes=-10", 100), { start: 90, end: 99 });
  assert.deepEqual(parseMediaRange("bytes=0-1000", 100), { start: 0, end: 99 });
  for (const range of [
    "bytes=100-",
    "bytes=5-4",
    "bytes=-0",
    "bytes=-",
    "bytes=0-1,5-6",
  ])
    assert.throws(() => parseMediaRange(range, 100));
});

test("media identifiers cannot escape the managed directory", () => {
  for (const value of ["../secret", "a/b", "a\\b", "", null, "a".repeat(81)])
    assert.equal(isLearningId(value), false);
  assert.equal(isLearningId("client-video-01"), true);
});
