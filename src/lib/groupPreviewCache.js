const CACHE_PREFIX = "ymr-whatsapp-preview-v1:";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const memoryCache = new Map();
const pendingRequests = new Map();

function canonicalInviteUrl(rawUrl) {
  const invite = new URL(rawUrl);
  invite.hash = "";
  invite.search = "";
  invite.pathname = invite.pathname.replace(/^\/invite\//, "/").replace(/\/$/, "");
  return invite.toString();
}

function readCache(inviteUrl) {
  const memory = memoryCache.get(inviteUrl);
  if (memory) return memory;
  try {
    const cached = JSON.parse(localStorage.getItem(`${CACHE_PREFIX}${inviteUrl}`) || "null");
    if (cached?.preview && cached.expiresAt > Date.now()) {
      memoryCache.set(inviteUrl, cached.preview);
      return cached.preview;
    }
  } catch {
    // Storage can be unavailable in private browsing; the in-memory cache still works.
  }
  return null;
}

function writeCache(inviteUrl, preview) {
  memoryCache.set(inviteUrl, preview);
  try {
    localStorage.setItem(`${CACHE_PREFIX}${inviteUrl}`, JSON.stringify({ preview, expiresAt: Date.now() + CACHE_TTL_MS }));
  } catch {
    // Continue without persistent browser storage if it is full or unavailable.
  }
}

export function getGroupPreview(inviteUrl) {
  let cacheKey;
  try { cacheKey = canonicalInviteUrl(inviteUrl); } catch { return Promise.resolve(null); }
  const cached = readCache(cacheKey);
  if (cached) return Promise.resolve(cached);
  if (pendingRequests.has(cacheKey)) return pendingRequests.get(cacheKey);

  const request = fetch(`/api/whatsapp-group-preview?url=${encodeURIComponent(cacheKey)}`)
    .then((response) => response.ok ? response.json() : null)
    .then((preview) => {
      if (preview && typeof preview.groupName === "string") writeCache(cacheKey, preview);
      return preview;
    })
    .finally(() => pendingRequests.delete(cacheKey));
  pendingRequests.set(cacheKey, request);
  return request;
}
