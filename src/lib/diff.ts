/**
 * Pure relationship computation & snapshot diff utilities.
 * No side effects – safe for both real uploads and sample data.
 */

import type { AccountEntry, AnalysisResult, Snapshot } from "./types";

function toMap(list: AccountEntry[]): Map<string, AccountEntry> {
  const m = new Map<string, AccountEntry>();
  for (const a of list) {
    m.set(a.username, a);
  }
  return m;
}

export function computeRelationships(
  followers: AccountEntry[],
  following: AccountEntry[],
  pending: AccountEntry[],
  source: "upload" | "sample",
  previousSnapshot?: Snapshot | null
): AnalysisResult {
  const followerMap = toMap(followers);
  const followingMap = toMap(following);
  const followingMissing = source === "upload" && followers.length > 0 && following.length === 0;

  const notFollowingBack: AccountEntry[] = [];
  const youDontFollowBack: AccountEntry[] = [];
  const mutuals: AccountEntry[] = [];

  if (!followingMissing) {
    for (const f of following) {
      if (followerMap.has(f.username)) {
        mutuals.push(f);
      } else {
        notFollowingBack.push(f);
      }
    }

    for (const f of followers) {
      if (!followingMap.has(f.username)) {
        youDontFollowBack.push(f);
      }
    }
  }

  const byName = (a: AccountEntry, b: AccountEntry) =>
    a.username.localeCompare(b.username);

  notFollowingBack.sort(byName);
  youDontFollowBack.sort(byName);
  mutuals.sort(byName);
  pending.sort(byName);

  const result: AnalysisResult = {
    followers,
    following,
    pending,
    notFollowingBack,
    youDontFollowBack,
    mutuals,
    meta: {
      followersCount: followers.length,
      followingCount: following.length,
      pendingCount: pending.length,
      analyzedAt: new Date().toISOString(),
      source,
      hasPreviousSnapshot: Boolean(previousSnapshot),
      warning: followingMissing
        ? "Following is 0 because this upload has no following.json or following.html. “Don’t follow you back” cannot be calculated from followers alone, so those tabs are left empty instead of pretending everyone follows you back. Your profile can also show more people than the file: the profile number is live, the export is a snapshot from when you requested it, and any date range other than All time leaves people out. Export again with Accounts Center → Download your information → Followers and following → All time → JSON, then drop that ZIP or the unzipped folder."
        : undefined,
    },
  };

  if (previousSnapshot && previousSnapshot.followers?.length && !followingMissing) {
    const prevSet = new Set(
      previousSnapshot.followers.map((u) => u.toLowerCase())
    );
    const currentSet = new Set(followers.map((a) => a.username));

    const unfollowedYou: AccountEntry[] = [];
    for (const u of prevSet) {
      if (!currentSet.has(u)) {
        unfollowedYou.push({ username: u });
      }
    }

    const newFollowers: AccountEntry[] = [];
    for (const a of followers) {
      if (!prevSet.has(a.username)) {
        newFollowers.push(a);
      }
    }

    unfollowedYou.sort(byName);
    newFollowers.sort(byName);

    result.unfollowedYou = unfollowedYou;
    result.newFollowers = newFollowers;
  }

  return result;
}

export function createSnapshot(result: AnalysisResult): Snapshot {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    followers: result.followers.map((a) => a.username),
    following: result.following.map((a) => a.username),
  };
}
