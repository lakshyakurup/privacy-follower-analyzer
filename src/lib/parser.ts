/**
 * Client-side Instagram data export parser.
 * Handles ZIP (preferred), standalone JSON, and HTML fallbacks.
 * Never transmits any user data – pure browser processing via JSZip + native APIs.
 */

import JSZip from "jszip";
import type {
  AccountEntry,
  AnalysisResult,
  ParseError,
  ParseOutcome,
} from "./types";
import { computeRelationships } from "./diff";

const FOLLOWERS_JSON_RE = /followers(?:_\d+)?\.json$/i;
const FOLLOWING_JSON_RE = /following\.json$/i;
const PENDING_JSON_RE = /pending_follow_requests\.json$/i;
const HTML_RE = /\.html?$/i;

/** Extract username from various Instagram export shapes */
function extractUsername(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  // Classic string title
  if (typeof obj.title === "string" && obj.title.trim()) {
    return obj.title.trim().toLowerCase();
  }

  // string_list_data shape (most common modern export)
  if (Array.isArray(obj.string_list_data) && obj.string_list_data[0]) {
    const entry = obj.string_list_data[0] as Record<string, unknown>;
    if (typeof entry.value === "string" && entry.value.trim()) {
      return entry.value.trim().toLowerCase();
    }
    if (typeof entry.href === "string") {
      const match = entry.href.match(/instagram\.com\/([^/?#]+)/i);
      if (match?.[1]) return match[1].toLowerCase();
    }
  }

  // Direct username field
  if (typeof obj.username === "string" && obj.username.trim()) {
    return obj.username.trim().toLowerCase();
  }

  return null;
}

function extractTimestamp(raw: unknown): number | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.timestamp === "number") return obj.timestamp;

  if (Array.isArray(obj.string_list_data) && obj.string_list_data[0]) {
    const entry = obj.string_list_data[0] as Record<string, unknown>;
    if (typeof entry.timestamp === "number") return entry.timestamp;
  }

  return undefined;
}

function toAccountEntry(raw: unknown): AccountEntry | null {
  const username = extractUsername(raw);
  if (!username) return null;

  const timestamp = extractTimestamp(raw);
  const entry: AccountEntry = { username };

  if (timestamp !== undefined) {
    entry.timestamp = timestamp;
    entry.date = new Date(timestamp * 1000).toISOString();
  }

  return entry;
}

function parseJsonArray(text: string): AccountEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }

  let items: unknown[] = [];

  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;

    // Common Instagram wrapper keys
    const candidateKeys = [
      "relationships_followers",
      "relationships_following",
      "relationships_follow_requests_sent",
      "string_list_data",
      "followers",
      "following",
    ];

    for (const key of candidateKeys) {
      if (Array.isArray(obj[key])) {
        items = obj[key] as unknown[];
        break;
      }
    }

    // Fallback: first array value found
    if (items.length === 0) {
      for (const v of Object.values(obj)) {
        if (Array.isArray(v)) {
          items = v;
          break;
        }
      }
    }
  }

  const accounts: AccountEntry[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    const entry = toAccountEntry(item);
    if (entry && !seen.has(entry.username)) {
      seen.add(entry.username);
      accounts.push(entry);
    }
  }

  return accounts;
}

/** Lightweight HTML scraper using DOMParser when available, regex fallback otherwise */
function parseHtmlFollowers(html: string): AccountEntry[] {
  const accounts: AccountEntry[] = [];
  const seen = new Set<string>();

  // Prefer DOMParser when running in the browser
  if (typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const links = doc.querySelectorAll('a[href*="instagram.com/"]');

      links.forEach((a) => {
        const href = a.getAttribute("href") || "";
        const match = href.match(/instagram\.com\/([a-zA-Z0-9._]+)\/?/i);
        if (!match?.[1]) return;

        const username = match[1].toLowerCase();
        const reserved = [
          "p", "reel", "reels", "stories", "explore", "accounts",
          "direct", "about", "legal", "privacy",
        ];
        if (reserved.includes(username) || seen.has(username)) return;

        seen.add(username);
        accounts.push({ username });
      });

      if (accounts.length > 0) return accounts;
    } catch {
      // fall through to regex
    }
  }

  // Regex fallback
  const hrefRe =
    /href=["']https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9._]+)\/?["']/gi;
  let match: RegExpExecArray | null;

  while ((match = hrefRe.exec(html)) !== null) {
    const username = match[1].toLowerCase();
    if (
      username &&
      !seen.has(username) &&
      !["p", "reel", "reels", "stories", "explore", "accounts"].includes(username)
    ) {
      seen.add(username);
      accounts.push({ username });
    }
  }

  return accounts;
}

function dedupe(list: AccountEntry[]): AccountEntry[] {
  const seen = new Set<string>();
  return list.filter((a) => {
    if (seen.has(a.username)) return false;
    seen.add(a.username);
    return true;
  });
}

async function extractFromZip(file: File): Promise<{
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  error?: ParseError;
}> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    return {
      followers: [],
      following: [],
      pending: [],
      error: {
        code: "INVALID_ZIP",
        message:
          "Could not read the ZIP file. Make sure it is a valid Instagram data export.",
      },
    };
  }

  let followers: AccountEntry[] = [];
  let following: AccountEntry[] = [];
  let pending: AccountEntry[] = [];

  const fileNames = Object.keys(zip.files);

  for (const name of fileNames) {
    const lower = name.toLowerCase();

    // Skip media, messages, stories, etc.
    if (
      lower.includes("/media/") ||
      lower.includes("/messages/") ||
      lower.includes("/stories/") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".png") ||
      lower.endsWith(".mp4") ||
      lower.endsWith(".webp")
    ) {
      continue;
    }

    const entry = zip.files[name];
    if (entry.dir) continue;

    try {
      const text = await entry.async("text");
      if (!text || text.trim().length === 0) continue;

      // Followers (JSON)
      if (
        FOLLOWERS_JSON_RE.test(name) ||
        (lower.includes("followers") && lower.endsWith(".json"))
      ) {
        const parsed = parseJsonArray(text);
        if (parsed.length > 0) followers = followers.concat(parsed);
        continue;
      }

      // Following (JSON)
      if (
        FOLLOWING_JSON_RE.test(name) ||
        (lower.includes("following") &&
          lower.endsWith(".json") &&
          !lower.includes("followers"))
      ) {
        const parsed = parseJsonArray(text);
        if (parsed.length > 0) following = following.concat(parsed);
        continue;
      }

      // Pending requests (JSON)
      if (
        PENDING_JSON_RE.test(name) ||
        (lower.includes("pending") && lower.endsWith(".json"))
      ) {
        const parsed = parseJsonArray(text);
        if (parsed.length > 0) pending = pending.concat(parsed);
        continue;
      }

      // HTML fallbacks
      if (HTML_RE.test(name)) {
        if (lower.includes("follower")) {
          const parsed = parseHtmlFollowers(text);
          if (parsed.length > followers.length) followers = parsed;
        } else if (lower.includes("following")) {
          const parsed = parseHtmlFollowers(text);
          if (parsed.length > following.length) following = parsed;
        }
      }
    } catch {
      // Ignore individual file parse errors and continue
    }
  }

  followers = dedupe(followers);
  following = dedupe(following);
  pending = dedupe(pending);

  if (followers.length === 0 && following.length === 0) {
    return {
      followers,
      following,
      pending,
      error: {
        code: "NO_FOLLOWERS",
        message:
          "No followers or following data found inside the ZIP. Ensure you selected the correct Instagram export (JSON + All time).",
      },
    };
  }

  return { followers, following, pending };
}

async function extractFromJsonOrHtml(file: File): Promise<{
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  error?: ParseError;
}> {
  const text = await file.text();
  const name = file.name.toLowerCase();

  if (
    name.endsWith(".json") ||
    text.trim().startsWith("[") ||
    text.trim().startsWith("{")
  ) {
    const accounts = parseJsonArray(text);

    if (name.includes("following") && !name.includes("followers")) {
      return { followers: [], following: accounts, pending: [] };
    }
    if (name.includes("pending")) {
      return { followers: [], following: [], pending: accounts };
    }
    // Default treat as followers
    return { followers: accounts, following: [], pending: [] };
  }

  if (
    HTML_RE.test(name) ||
    text.includes("<html") ||
    text.includes("instagram.com")
  ) {
    const accounts = parseHtmlFollowers(text);
    if (name.includes("following") && !name.includes("followers")) {
      return { followers: [], following: accounts, pending: [] };
    }
    return { followers: accounts, following: [], pending: [] };
  }

  return {
    followers: [],
    following: [],
    pending: [],
    error: {
      code: "UNSUPPORTED_FORMAT",
      message:
        "Unsupported file type. Please upload a ZIP, JSON, or HTML export from Instagram.",
    },
  };
}

/**
 * Main entry: parse a user-supplied File (ZIP preferred) entirely in the browser.
 */
export async function parseExportFile(file: File): Promise<ParseOutcome> {
  if (!file || file.size === 0) {
    return {
      ok: false,
      error: {
        code: "EMPTY_FILE",
        message: "The selected file is empty.",
      },
    };
  }

  const isZip =
    file.name.toLowerCase().endsWith(".zip") ||
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed";

  let result: {
    followers: AccountEntry[];
    following: AccountEntry[];
    pending: AccountEntry[];
    error?: ParseError;
  };

  if (isZip) {
    result = await extractFromZip(file);
  } else {
    result = await extractFromJsonOrHtml(file);
  }

  if (result.error) {
    return { ok: false, error: result.error };
  }

  const analysis = computeRelationships(
    result.followers,
    result.following,
    result.pending,
    "upload"
  );

  return { ok: true, data: analysis };
}
