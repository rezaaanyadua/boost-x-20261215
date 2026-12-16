// Entry program for the make.fun Boost X daily bounty, round
// boost-x-daily-20261215-2000 (opens 16 Dec 2026 03:00 WIB, closes
// 17 Dec 2026 03:00 WIB).
//
// The real entry is the four X posts named in POSTS.json. Each one quotes
// or replies directly to a different recent @makefunai post from the
// pool (floor post 2130763312912814529 onwards), was posted from the
// public account @zkii_gr, carries make.fun or @makefunai plus this
// round's play code in its own words, and @zkii_gr liked every
// @makefunai post it answered. The house reads POSTS.json from this
// repository and the engagement counts from X itself.
//
// This program only hands the list over: it validates POSTS.json, then
// writes the exact same bytes into the output directory and exits 0.
// Nothing it writes is scored.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const POST_ADDRESS =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

function directoryFrom(envName: string, fallback: string): string {
  const value = process.env[envName];
  return value !== undefined && value !== "" ? value : fallback;
}

function fail(message: string): never {
  console.error(`boost-x 20261215 entry: ${message}`);
  process.exit(1);
}

function readPosts(sourceDir: string): Buffer {
  const sourcePath = join(sourceDir, "POSTS.json");
  let raw: Buffer;
  try {
    raw = readFileSync(sourcePath);
  } catch (error) {
    fail(`could not read ${sourcePath}: ${(error as Error).message}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.toString("utf8"));
  } catch (error) {
    fail(`POSTS.json is not valid JSON: ${(error as Error).message}`);
  }

  if (parsed === null || typeof parsed !== "object") {
    fail("POSTS.json must hold an object with a posts list");
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    fail("POSTS.json must name between 1 and 4 posts");
  }
  const seen = new Set<string>();
  for (const post of posts) {
    if (typeof post !== "string" || !POST_ADDRESS.test(post)) {
      fail(`not a post address: ${String(post)}`);
    }
    if (seen.has(post)) {
      fail(`post named twice: ${post}`);
    }
    seen.add(post);
  }
  return raw;
}

function main(): void {
  const sourceDir = directoryFrom("MAKEFUN_BOT_DIR", "/bot");
  const targetDir = directoryFrom("MAKEFUN_OUTPUT_DIR", "/output");
  // Validate first, write second: a malformed list must fail the run
  // loudly instead of handing the house a file it would refuse anyway.
  const raw = readPosts(sourceDir);
  mkdirSync(targetDir, { recursive: true });
  writeFileSync(join(targetDir, "POSTS.json"), raw);
}

main();
