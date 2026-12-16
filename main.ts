// Boost X, round boost-x-daily-20261215-2000.
//
// Four posts from @zkii_gr are the entry; this file is only the courier.
// It reads POSTS.json next to itself (or in MAKEFUN_BOT_DIR), sanity
// checks the list, and drops an untouched copy into MAKEFUN_OUTPUT_DIR
// so the house scores exactly the addresses we entered with.
//
// Run locally:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const STATUS_URL = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([^/]+)\/status\/(\d+)$/;

function envDir(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

function bail(reason: string): never {
  console.error(`boost-x-20261215: ${reason}`);
  process.exit(1);
}

function loadEntry(botDir: string): Buffer {
  const path = join(botDir, "POSTS.json");
  let bytes: Buffer;
  try {
    bytes = readFileSync(path);
  } catch (err) {
    bail(`cannot read ${path} (${(err as Error).message})`);
  }
  let data: unknown;
  try {
    data = JSON.parse(bytes.toString("utf8"));
  } catch (err) {
    bail(`POSTS.json does not parse (${(err as Error).message})`);
  }
  const posts = (data as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(posts) || posts.length === 0 || posts.length > 4) {
    bail("posts must be a list of 1 to 4 addresses");
  }
  const unique = new Set<string>();
  const handles = new Set<string>();
  for (const post of posts) {
    const match = typeof post === "string" ? STATUS_URL.exec(post) : null;
    if (!match) bail(`bad post address: ${String(post)}`);
    if (unique.has(post)) bail(`duplicate post address: ${post}`);
    unique.add(post);
    handles.add(match[3].toLowerCase());
  }
  // Every entered post must come from the one account that played.
  if (handles.size !== 1) {
    bail(`posts span ${handles.size} accounts, expected exactly one`);
  }
  return bytes;
}

const botDir = envDir("MAKEFUN_BOT_DIR", "/bot");
const outDir = envDir("MAKEFUN_OUTPUT_DIR", "/output");
const entry = loadEntry(botDir);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), entry);
console.log("boost-x-20261215: POSTS.json handed over");
