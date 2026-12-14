/**
 * Keyless Farcaster user lookup through the public Warpcast API.
 * Used when NEYNAR_API_KEY is not configured: the app still gets profile data,
 * but the Neynar quality score is not available (score defaults to 1 so the
 * participation gate can be controlled by NEYNAR_MIN_USER_SCORE alone).
 */

export interface PublicFcUser {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
  followerCount: number;
  followingCount: number;
  bio: string;
}

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<number, { at: number; user: PublicFcUser | null }>();

export async function fetchPublicUser(fid: number): Promise<PublicFcUser | null> {
  const hit = cache.get(fid);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.user;
  try {
    const r = await fetch(`https://api.warpcast.com/v2/user?fid=${fid}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) {
      cache.set(fid, { at: Date.now(), user: null });
      return null;
    }
    const j = await r.json();
    const u = j?.result?.user;
    if (!u) return null;
    const user: PublicFcUser = {
      fid: Number(u.fid),
      username: u.username || `fid${u.fid}`,
      displayName: u.displayName || u.username || `fid${u.fid}`,
      pfpUrl: u.pfp?.url || "",
      followerCount: Number(u.followerCount || 0),
      followingCount: Number(u.followingCount || 0),
      bio: u.profile?.bio?.text || "",
    };
    cache.set(fid, { at: Date.now(), user });
    return user;
  } catch {
    return null;
  }
}

export async function fetchPublicUsers(fids: number[]): Promise<PublicFcUser[]> {
  const out: PublicFcUser[] = [];
  for (let i = 0; i < fids.length; i += 5) {
    const batch = fids.slice(i, i + 5);
    const users = await Promise.all(batch.map((f) => fetchPublicUser(f)));
    for (const u of users) if (u) out.push(u);
  }
  return out;
}
