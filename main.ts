// Entry program for the make.fun X-boost bounty "boost-x-daily-20261211-2000".
//
// It reads POSTS.json from this repository, checks that the list is well
// formed (one to four posts, all from one public X account that is not
// @makefunai, no post named twice), and copies the file byte for byte into
// the output directory. It exits non-zero on any problem, so a bad list can
// never slip through silently.
//
// Usage:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The repository root is the directory holding this file; the output
// directory comes from the environment, defaulting to /output.
const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// An X post address, as X shows it: x.com or twitter.com, with an optional
// www. or mobile. prefix, /<handle>/status/<digits>, or the web form
// /i/web/status/<digits> (which carries no handle).
const POST_URL =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:([A-Za-z0-9_]+)\/status\/(\d+)|i\/web\/status\/(\d+))(?:[?#].*)?$/;

function fail(message) {
  throw new Error(`POSTS.json invalid: ${message}`);
}

// Read the list exactly as stored, so the copy below is byte for byte.
const raw = readFileSync(join(repoDir, "POSTS.json"), "utf8");
let parsed;
try {
  parsed = JSON.parse(raw);
} catch {
  fail("not valid JSON");
}
if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
  fail("must be an object with a \"posts\" list");
}
const posts = parsed.posts;
if (!Array.isArray(posts)) {
  fail("\"posts\" must be a list of post addresses");
}
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, got ${posts.length}`);
}

// Every item must be a well-formed X post address, from one account only.
const handles = new Set();
const ids = new Set();
for (const item of posts) {
  const match = item.match(POST_URL);
  if (typeof item !== "string" || !match) {
    fail(`not an X post address: ${JSON.stringify(item)}`);
  }
  const handle = match[1];
  if (handle !== undefined) {
    if (handle.toLowerCase() === "makefunai") {
      fail("posts must not be by @makefunai");
    }
    handles.add(handle.toLowerCase());
  }
  const id = match[2] ?? match[3];
  if (ids.has(id)) {
    fail(`post named twice: ${id}`);
  }
  ids.add(id);
}
if (handles.size > 1) {
  fail("all posts must come from one X account");
}

// Copy the file, unchanged, into the output directory, then read the copy
// back and prove it is byte for byte identical to the original: a silent
// partial write must never pass as a good copy.
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "POSTS.json");
writeFileSync(outPath, raw, "utf8");
const copied = readFileSync(outPath, "utf8");
if (copied !== raw) {
  throw new Error("copy check failed: output POSTS.json differs from the original");
}

console.log(`OK: ${posts.length} post(s) from @${[...handles][0]} copied to ${outPath}`);
for (const item of posts) {
  console.log(`  - ${item}`);
}
