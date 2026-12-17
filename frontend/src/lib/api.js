
const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" &&
  window.location.hostname === "localhost"
    ? "http://localhost:3001"
    : "")
).replace(/\/+$/, "");

export function apiFetch(path, options) {
  if (!apiBaseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  let endpoint = path.startsWith("/") ? path : `/${path}`;

  // Prevent duplicate /api prefixes
  if (
    apiBaseUrl.endsWith("/api") &&
    endpoint.startsWith("/api/")
  ) {
    endpoint = endpoint.substring(4);
  }

  return fetch(`${apiBaseUrl}${endpoint}`, options);
}
