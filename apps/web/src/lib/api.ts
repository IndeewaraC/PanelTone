import type { ApiHealth } from "@paneltone/shared";

export async function getApiHealth(signal?: AbortSignal): Promise<ApiHealth> {
  const response = await fetch("/api/health", { ...(signal ? { signal } : {}) });
  if (!response.ok) throw new Error("PanelTone API is unavailable.");
  return response.json() as Promise<ApiHealth>;
}
