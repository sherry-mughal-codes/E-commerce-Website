const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

export function apiUrl(path: string): string {
  const cleaned = path.replace(/^\/+|\/+$/g, "");
  const qIndex = cleaned.indexOf("?");
  if (qIndex === -1) {
    return `${apiBase}/${cleaned}/`;
  }
  const routePart = cleaned.slice(0, qIndex).replace(/\/+$/g, "");
  const queryPart = cleaned.slice(qIndex);
  return `${apiBase}/${routePart}/${queryPart}`;
}
