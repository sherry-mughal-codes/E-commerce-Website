const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

export function apiUrl(path: string): string {
  return `${apiBase}/${path.replace(/^\/+|\/+$/g, "")}/`;
}
