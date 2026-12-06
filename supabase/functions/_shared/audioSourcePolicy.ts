export function allowedAudioSource(input: string, backendOrigin: string): URL | null {
  try {
    const url = new URL(input);
    const backend = new URL(backendOrigin);
    if (url.protocol !== 'https:' || url.origin !== backend.origin || url.username || url.password) return null;
    if (!/^\/storage\/v1\/object\/(?:sign|authenticated)\//.test(url.pathname)) return null;
    return url;
  } catch { return null; }
}