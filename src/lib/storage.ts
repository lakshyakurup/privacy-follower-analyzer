/**
 * Optional localStorage snapshot helpers.
 * Only usernames + timestamp are stored – never full export payloads.
 * Fully SSR-safe.
 */

import type { Snapshot } from "./types";

const KEY = "pfa_snapshot_v1";

export function loadSnapshot(): Snapshot | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Snapshot;
    if (parsed?.version === 1 && Array.isArray(parsed.followers)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSnapshot(snapshot: Snapshot): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot));
  } catch {
    // Quota exceeded or private mode – silently ignore
  }
}

export function clearSnapshot(): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function hasSnapshot(): boolean {
  return loadSnapshot() !== null;
}
