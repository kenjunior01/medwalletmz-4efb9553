// After a new version is published, a tab that is still open asks for page files
// that no longer exist. Reload once so the tab picks up the current version.
const KEY = "chunk_reload_at";
const WINDOW_MS = 60_000;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed|Unable to preload CSS/i.test(message);
}

/** True when a reload is allowed: at most one per minute, so a real outage cannot loop. */
export function shouldReloadForChunkError(storage: Pick<Storage, "getItem" | "setItem">, now = Date.now()): boolean {
  const last = Number(storage.getItem(KEY) ?? 0);
  if (last && now - last < WINDOW_MS) return false;
  storage.setItem(KEY, String(now));
  return true;
}

export function reloadForChunkError(error: unknown): boolean {
  if (typeof window === "undefined" || !isChunkLoadError(error)) return false;
  try {
    if (!shouldReloadForChunkError(window.sessionStorage)) return false;
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
