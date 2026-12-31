/** True inside the Android app, where these same pages run in Tauri. */
export const isApp = () => '__TAURI_INTERNALS__' in globalThis

/**
 * Where a status card link points. The app's own address only works on this phone, so the app
 * needs the public website's address (NEXT_PUBLIC_SITE_URL). Without one there is no link to share.
 */
export function siteOrigin(): string | null {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '')
  if (site) return site
  return isApp() ? null : window.location.origin
}
