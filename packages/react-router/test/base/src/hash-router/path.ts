/**
 * The path the hash router app is served at, appended to Vite's base so previews keep working.
 *
 * Kept apart from the app itself so Main.tsx can link to it without pulling a second Ionic
 * router into App's module graph.
 */
export const HASH_ROUTER_PATH = `${import.meta.env?.BASE_URL?.replace(/\/$/, '') || ''}/hash-router`;
