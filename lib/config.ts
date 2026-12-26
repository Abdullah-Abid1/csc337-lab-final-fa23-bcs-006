// Server-only configuration. API_BASE_URL is set in .env.local locally and in the
// Vercel project settings in production. It is never committed.
export function apiBaseUrl() {
  const url = process.env.API_BASE_URL;
  if (!url) throw new Error("API_BASE_URL is not set");
  return url.replace(/\/+$/, "");
}

export function apiUrl(path: string) {
  return `${apiBaseUrl()}/api/v1${path}`;
}
