import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

// Isolated localhost credentials exist only in this child process, not in .env files.
const port = Number(process.env.LEARNING_TEST_PORT || 3100);
const base = `http://127.0.0.1:${port}`;
const pin = randomBytes(12).toString("hex");
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--webpack",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  {
    env: {
      ...process.env,
      ADMIN_PIN: pin,
      ADMIN_SESSION_SECRET: randomBytes(48).toString("hex"),
      SUPABASE_SERVICE_ROLE_KEY: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);
let serverOutput = "";
server.stdout.on("data", (chunk) => {
  serverOutput = (serverOutput + chunk.toString()).slice(-10000);
  if (process.env.LEARNING_TEST_VERBOSE) process.stdout.write(chunk);
});
server.stderr.on("data", (chunk) => {
  serverOutput = (serverOutput + chunk.toString()).slice(-10000);
  if (process.env.LEARNING_TEST_VERBOSE) process.stderr.write(chunk);
});
let cookie = "";
const fixtures = [];
let mediaId;
const fixtureId = `smoke-${randomUUID()}`;

async function request(
  url,
  { status = 200, authenticated = true, ...options } = {},
) {
  const response = await fetch(`${base}${url}`, {
    ...options,
    headers: {
      ...(authenticated ? { Cookie: cookie } : {}),
      ...options.headers,
    },
  });
  assert.equal(
    response.status,
    status,
    `${options.method || "GET"} ${url}: unexpected status`,
  );
  return response;
}
const json = (value) => ({ "Content-Type": "application/json", ...value });

try {
  let ready = false;
  for (let attempt = 0; attempt < 90; attempt++) {
    if (server.exitCode !== null)
      throw new Error(`Dev server exited (${server.exitCode}).`);
    try {
      const response = await fetch(`${base}/api/auth`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      /* Wait for the owned dev server to bind. */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert(ready, "Dev server did not become ready.");
  const login = await request("/api/auth", {
    method: "POST",
    authenticated: false,
    headers: json(),
    body: JSON.stringify({ pin }),
  });
  cookie = login.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  assert(cookie, "Admin session cookie missing.");
  await request("/api/learning", { authenticated: false, status: 401 });
  await request("/api/learning?admin=1", { authenticated: false, status: 401 });
  await request("/api/learning", {
    method: "POST",
    authenticated: false,
    status: 401,
    headers: json(),
    body: "{}",
  });
  await request("/api/learning/uploads", {
    method: "POST",
    authenticated: false,
    status: 401,
    headers: json(),
    body: "{}",
  });
  await request("/api/learning/users", { authenticated: false, status: 401 });
  await request("/api/learning/session", {
    method: "POST",
    authenticated: false,
    status: 503,
    headers: json(),
    body: JSON.stringify({
      email: "fixture@example.test",
      password: "fixture-password-only",
    }),
  });
  await request("/api/learning/users", { status: 503 });
  await request("/api/learning", {
    method: "POST",
    status: 403,
    headers: json({ Origin: "https://unrelated.example" }),
    body: "{}",
  });
  console.log(
    "PASS: anonymous requests cannot access catalog, media management, accounts, or writes; foreign origins denied.",
  );

  const draft = {
    id: fixtureId,
    title: "Pengujian lokal",
    summary: "",
    category: "Dasar",
    level: "Pemula",
    content: "はじめまして。",
    order: 9999,
    durationMinutes: 1,
    published: false,
    mediaIds: [],
  };
  await request("/api/learning", {
    method: "POST",
    headers: json(),
    body: JSON.stringify(draft),
  });
  fixtures.push(fixtureId);
  const admin = await (await request("/api/learning?admin=1")).json();
  assert(admin.modules.some((item) => item.id === fixtureId));

  const file = Buffer.from("%PDF-1.4\nLocal test fixture.\n%%EOF");
  const reservation = await (
    await request("/api/learning/uploads", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        filename: "local-test.pdf",
        mimeType: "application/pdf",
        size: file.length,
      }),
    })
  ).json();
  mediaId = reservation.id;
  await request(reservation.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/pdf" },
    body: file,
  });
  await request(`/api/learning/uploads/${mediaId}`, { method: "POST" });
  await request("/api/learning", {
    method: "POST",
    headers: json(),
    body: JSON.stringify({ ...draft, published: true, mediaIds: [mediaId] }),
  });
  const ranged = await request(`/api/learning/media/${mediaId}`, {
    headers: { Range: "bytes=0-1" },
    status: 206,
  });
  assert.equal(ranged.headers.get("Content-Range"), `bytes 0-1/${file.length}`);
  assert.equal(await ranged.text(), "%P");
  await request(`/api/learning/media/${mediaId}`, {
    headers: { Range: "bytes=999999-" },
    status: 416,
  });
  await request(`/api/learning/media/${mediaId}`, {
    authenticated: false,
    status: 401,
  });
  await request(`/api/learning/uploads/${mediaId}`, {
    method: "DELETE",
    status: 409,
  });
  const usage = await (await request("/api/learning?admin=1")).json();
  assert(usage.storage.used >= file.length);
  console.log(
    "PASS: draft/save/publish, streamed upload, media access, iOS byte ranges, quota accounting, and attachment deletion guard.",
  );

  await request(`/api/learning/${fixtureId}`, { method: "DELETE" });
  fixtures.length = 0;
  await request(`/api/learning/uploads/${mediaId}`, { method: "DELETE" });
  mediaId = undefined;
  await request("/api/learning", {
    method: "POST",
    headers: json(),
    status: 400,
    body: JSON.stringify({ ...draft, content: "", published: true }),
  });
  const shell = await (
    await request("/belajar", { authenticated: false })
  ).text();
  assert(
    !shell.includes("Minna no Nihongo — Bab"),
    "Private lesson title leaked into public HTML.",
  );
  assert(
    shell.includes("noindex"),
    "Learning shell should request no indexing.",
  );
  const manifest = await (
    await request("/belajar/manifest.webmanifest", { authenticated: false })
  ).json();
  assert.equal(manifest.display, "standalone");
  console.log(
    "PASS: cleanup, empty-publication validation, private HTML shell, and home-screen manifest.",
  );

  if (process.argv.includes("--keep-open")) {
    await fs.mkdir(".local", { recursive: true });
    // Chrome DevTools can execute this local test helper without exposing credentials in output.
    await fs.writeFile(
      ".local/browser-learning-login.js",
      `async () => { const r = await fetch('/api/auth', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:${JSON.stringify(pin)}})}); return {status:r.status}; }`,
      "utf8",
    );
    console.log(
      `Preview: ${base}/belajar (development data and temporary test session only).`,
    );
    await new Promise((resolve) => {
      process.once("SIGINT", resolve);
      process.once("SIGTERM", resolve);
    });
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Smoke test failed.");
  console.error(serverOutput);
  process.exitCode = 1;
} finally {
  for (const id of fixtures)
    await request(`/api/learning/${id}`, { method: "DELETE" }).catch(
      () => undefined,
    );
  if (mediaId)
    await request(`/api/learning/uploads/${mediaId}`, {
      method: "DELETE",
    }).catch(() => undefined);
  await fs.rm(path.resolve(".local/browser-learning-login.js"), {
    force: true,
  });
  server.kill();
}
