/**
 * NS membership lookup.
 *
 * Both sources are used and merged (union):
 *   1. NS_ALLOWLIST_FIDS  — comma separated FIDs in the environment
 *   2. data/ns-members.json — {"fids":[...]} or a bare array
 *      (path from NS_MEMBERS_FILE, default /root/secretsanta/data/ns-members.json)
 *
 * The value here is only a hint for the UI: the NS IRL mode itself is a switch
 * the user flips, so nobody is blocked from the app by this check.
 */

import { existsSync, readFileSync } from "node:fs";

const MEMBERS_FILE =
  process.env.NS_MEMBERS_FILE || "/root/secretsanta/data/ns-members.json";

export function nsAllowlistFids(): Set<number> {
  const raw = process.env.NS_ALLOWLIST_FIDS || "";
  return new Set(
    raw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
  );
}

export function nsMembersFileFids(): Set<number> {
  const out = new Set<number>();
  if (!existsSync(MEMBERS_FILE)) return out;
  try {
    const j = JSON.parse(readFileSync(MEMBERS_FILE, "utf8"));
    const arr: number[] = Array.isArray(j)
      ? j
      : Array.isArray(j?.fids)
      ? j.fids
      : [];
    for (const v of arr) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) out.add(n);
    }
  } catch {
    // bad JSON: ignore the file rather than fail the request
  }
  return out;
}

export interface NsMembership {
  member: boolean;
  via: string[];
}

export function checkNsMember(fid: number): NsMembership {
  const via: string[] = [];
  if (!Number.isFinite(fid) || fid <= 0) return { member: false, via };
  if (nsAllowlistFids().has(fid)) via.push("allowlist");
  if (nsMembersFileFids().has(fid)) via.push("members-file");
  return { member: via.length > 0, via };
}
