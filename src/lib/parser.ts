/**
 * Client-side Instagram data export parser.
 * ZIP, JSON, and HTML stay in the browser. Nothing is uploaded.
 */

import JSZip from "jszip";
import type { AccountEntry, ParseError, ParseOutcome } from "./types";
import { computeRelationships } from "./diff";

type Bucket = "followers" | "following" | "pending";

const RESERVED = new Set([
  "_u",
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "accounts",
  "direct",
  "about",
  "legal",
  "privacy",
  "tv",
  "share",
]);

export interface ExtractedLists {
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  filesRead: string[];
  error?: ParseError;
}

function normalizeHandle(raw: string): string | null {
  let handle = raw.trim().toLowerCase().replace(/^@/, "").replace(/\/+$/, "");
  try {
    handle = decodeURIComponent(handle);
  } catch {
    /* keep the raw handle */
  }
  if (!/^[a-z0-9._]{1,30}$/.test(handle)) return null;
  if (RESERVED.has(handle) || handle.startsWith(".") || handle.endsWith(".")) return null;
  return handle;
}

function usernameFromHref(href: string): string | null {
  let path = href.trim();
  try {
    path = new URL(href, "https://www.instagram.com").pathname;
  } catch {
    const match = href.match(/instagram\.com(\/[^?#]*)/i);
    path = match?.[1] ?? href;
  }
  const parts = path.split("/").filter(Boolean);
  for (let i = parts.length - 1; i >= 0; i--) {
    const handle = normalizeHandle(parts[i] ?? "");
    if (handle) return handle;
  }
  return null;
}

function toAccount(raw: unknown): AccountEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  let fromValue: string | null = null;
  let fromTitle: string | null = null;
  let fromHref: string | null = null;
  let timestamp: number | undefined;

  if (typeof obj.value === "string") fromValue = normalizeHandle(obj.value);
  if (!fromValue && typeof obj.username === "string") fromValue = normalizeHandle(obj.username);
  if (typeof obj.title === "string") fromTitle = normalizeHandle(obj.title);
  if (typeof obj.href === "string") fromHref = usernameFromHref(obj.href);
  if (typeof obj.timestamp === "number") timestamp = obj.timestamp;

  if (Array.isArray(obj.string_list_data)) {
    for (const item of obj.string_list_data) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      if (!fromValue && typeof row.value === "string") fromValue = normalizeHandle(row.value);
      if (!fromHref && typeof row.href === "string") fromHref = usernameFromHref(row.href);
      if (timestamp === undefined && typeof row.timestamp === "number") timestamp = row.timestamp;
    }
  }

  if (Array.isArray(obj.label_values)) {
    for (const item of obj.label_values) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const label = typeof row.label === "string" ? row.label.toLowerCase() : "";
      if (typeof row.value === "string") {
        if (!fromHref && /href|url|link/.test(label)) fromHref = usernameFromHref(row.value);
        if (!fromValue && /user|name|title|value/.test(label)) fromValue = normalizeHandle(row.value);
        if (!fromHref) fromHref = usernameFromHref(row.value);
      }
      if (timestamp === undefined && typeof row.timestamp === "number") timestamp = row.timestamp;
    }
  }

  const username = fromValue || fromHref || fromTitle;
  if (!username) return null;
  const entry: AccountEntry = { username };
  if (timestamp !== undefined && Number.isFinite(timestamp) && timestamp > 0) {
    entry.timestamp = timestamp;
    entry.date = new Date(timestamp * 1000).toISOString();
  }
  return entry;
}

function dedupe(list: AccountEntry[]): AccountEntry[] {
  const seen = new Map<string, AccountEntry>();
  for (const entry of list) {
    const prev = seen.get(entry.username);
    if (!prev || (entry.timestamp && !prev.timestamp)) seen.set(entry.username, entry);
  }
  return [...seen.values()];
}

function collectFromJson(node: unknown, into: AccountEntry[], depth = 0) {
  if (depth > 10 || node == null) return;
  if (Array.isArray(node)) {
    for (const item of node) collectFromJson(item, into, depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const direct = toAccount(obj);
  if (direct && (obj.string_list_data || obj.label_values || obj.href || obj.username || obj.title || obj.value)) {
    into.push(direct);
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object") collectFromJson(value, into, depth + 1);
  }
}

function scrapeLoose(text: string): AccountEntry[] {
  const found: AccountEntry[] = [];
  const titleRe = /"title"\s*:\s*"([^"\\]{1,64})"/g;
  let match: RegExpExecArray | null;
  while ((match = titleRe.exec(text))) {
    const username = normalizeHandle(match[1] ?? "");
    if (username) found.push({ username });
  }
  const hrefRe = /instagram\.com\/(?:_u\/)?([A-Za-z0-9._]{1,30})/gi;
  while ((match = hrefRe.exec(text))) {
    const username = normalizeHandle(match[1] ?? "");
    if (username) found.push({ username });
  }
  return dedupe(found);
}

function parseJson(text: string): AccountEntry[] {
  const cleaned = text.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return scrapeLoose(cleaned);
  }
  const found: AccountEntry[] = [];
  collectFromJson(parsed, found);
  const accounts = dedupe(found);
  return accounts.length > 0 ? accounts : scrapeLoose(cleaned);
}

function parseHtml(html: string): AccountEntry[] {
  const found: AccountEntry[] = [];
  if (typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll("a[href]").forEach((anchor) => {
        const href = anchor.getAttribute("href") || "";
        if (!/instagram\.com/i.test(href) && !href.includes("_u/") && !href.startsWith("/")) return;
        const text = normalizeHandle(anchor.textContent || "");
        const fromHref = usernameFromHref(href);
        const username = text || fromHref;
        if (username) found.push({ username });
      });
      doc.querySelectorAll("h1, h2").forEach((heading) => {
        const username = normalizeHandle(heading.textContent || "");
        if (username && username !== "following" && username !== "followers") found.push({ username });
      });
    } catch {
      /* regex below */
    }
  }
  return dedupe(found.concat(scrapeLoose(html)));
}

/** Use the file name only. The parent folder is named followers_and_following for every list. */
function classifyName(path: string): Bucket | null {
  const base = path.replace(/\\/g, "/").split("/").pop()?.toLowerCase() ?? "";
  if (!/\.(json|html?)$/.test(base)) return null;
  if (
    /blocked|restrict|close_friend|hide_story|recently_unfollowed|removed_suggestion|hashtag|favorited|liked_|secret_/.test(
      base,
    )
  ) {
    return null;
  }
  if (base.includes("pending") || base.includes("follow_request") || base.includes("requests_sent")) {
    return "pending";
  }
  if (base.includes("following") && !base.includes("follower")) return "following";
  if (base.includes("follower")) return "followers";
  return null;
}

function kindFromText(text: string, fallback: Bucket | null): Bucket | null {
  const head = text.slice(0, 8000).toLowerCase();
  if (head.includes("relationships_follow_requests") || head.includes("follow_requests_sent")) return "pending";
  if (head.includes("relationships_following")) return "following";
  if (head.includes("relationships_followers")) return "followers";
  return fallback;
}

function skipPath(path: string): boolean {
  const lower = path.toLowerCase();
  return /\/(media|messages|stories|ads|inbox)\//.test(lower) || /\.(jpe?g|png|mp4|webp|heic|mov)$/.test(lower);
}

function accountsFrom(name: string, text: string): AccountEntry[] {
  const lower = name.toLowerCase();
  const trimmed = text.trim();
  if (lower.endsWith(".html") || lower.endsWith(".htm") || trimmed.startsWith("<")) return parseHtml(text);
  return parseJson(text);
}

function isZipFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith(".zip") || file.type === "application/zip" || file.type === "application/x-zip-compressed";
}

async function extractFromZip(file: File): Promise<ExtractedLists> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    try {
      zip = await JSZip.loadAsync(await file.arrayBuffer());
    } catch {
      return {
        followers: [],
        following: [],
        pending: [],
        filesRead: [],
        error: {
          code: "INVALID_ZIP",
          message: "Could not read that ZIP. Download the export again from the Instagram email and drop the .zip.",
        },
      };
    }
  }

  const buckets: Record<Bucket, AccountEntry[]> = { followers: [], following: [], pending: [] };
  const filesRead: string[] = [];

  for (const name of Object.keys(zip.files)) {
    const entry = zip.files[name];
    if (!entry || entry.dir || skipPath(name)) continue;
    const lower = name.toLowerCase();
    if (!/\.(json|html?)$/.test(lower)) continue;
    const named = classifyName(name);
    if (
      !named &&
      !/follow/.test(lower) &&
      !lower.endsWith(".html") &&
      !lower.endsWith(".htm")
    ) {
      continue;
    }

    let text = "";
    try {
      text = await entry.async("text");
    } catch {
      filesRead.push(`${name.split("/").pop()} → unreadable`);
      continue;
    }
    if (!text.trim()) continue;

    const kind = kindFromText(text, named);
    if (!kind) continue;
    const accounts = accountsFrom(name, text);
    filesRead.push(`${name.split("/").pop()} → ${kind} (${accounts.length})`);
    if (accounts.length) buckets[kind] = buckets[kind].concat(accounts);
  }

  return {
    followers: dedupe(buckets.followers),
    following: dedupe(buckets.following),
    pending: dedupe(buckets.pending),
    filesRead,
  };
}

async function extractLoose(file: File): Promise<ExtractedLists> {
  const text = await file.text();
  const named = classifyName(file.name);
  const lower = file.name.toLowerCase();
  const trimmed = text.trim();
  const isJson = lower.endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[");
  const isHtml = lower.endsWith(".html") || lower.endsWith(".htm") || trimmed.startsWith("<") || text.includes("instagram.com");

  if (!isJson && !isHtml) {
    return {
      followers: [],
      following: [],
      pending: [],
      filesRead: [],
      error: {
        code: "UNSUPPORTED_FORMAT",
        message: "Use Instagram’s .zip, or the followers and following .json / .html files.",
      },
    };
  }

  const accounts = isHtml && !isJson ? parseHtml(text) : accountsFrom(file.name, text);
  const guessed =
    named ??
    (lower.includes("pending") || lower.includes("follow_request")
      ? "pending"
      : lower.includes("following") && !lower.includes("follower")
        ? "following"
        : lower.includes("follower")
          ? "followers"
          : null);
  const kind = kindFromText(text, guessed);
  if (!kind || !accounts.length) {
    return {
      followers: [],
      following: [],
      pending: [],
      filesRead: kind ? [`${file.name} → ${kind} (0)`] : [],
      error: {
        code: "NO_FOLLOWERS",
        message: `${file.name} did not contain a followers or following list.`,
      },
    };
  }

  return {
    followers: kind === "followers" ? accounts : [],
    following: kind === "following" ? accounts : [],
    pending: kind === "pending" ? accounts : [],
    filesRead: [`${file.name} → ${kind} (${accounts.length})`],
  };
}

export async function parseExportFile(input: File | File[]): Promise<ParseOutcome> {
  const files = (Array.isArray(input) ? input : [input]).filter((file) => file && file.size > 0);
  if (!files.length) {
    return { ok: false, error: { code: "EMPTY_FILE", message: "The selected file is empty." } };
  }

  let followers: AccountEntry[] = [];
  let following: AccountEntry[] = [];
  let pending: AccountEntry[] = [];
  const filesRead: string[] = [];
  let onlyError: ParseError | undefined;

  for (const file of files) {
    const part = isZipFile(file) ? await extractFromZip(file) : await extractLoose(file);
    filesRead.push(...part.filesRead);
    if (part.error) {
      onlyError = part.error;
      continue;
    }
    followers = followers.concat(part.followers);
    following = following.concat(part.following);
    pending = pending.concat(part.pending);
  }

  followers = dedupe(followers);
  following = dedupe(following);
  pending = dedupe(pending);

  if (!followers.length && !following.length) {
    return {
      ok: false,
      error: onlyError ?? {
        code: "NO_FOLLOWERS",
        message: "No followers or following list was in that upload. Export Followers and following, All time, as JSON.",
        details: filesRead.length ? `Read: ${filesRead.join(", ")}` : undefined,
      },
    };
  }

  const analysis = computeRelationships(followers, following, pending, "upload");
  analysis.meta.filesRead = filesRead;
  return { ok: true, data: analysis };
}
