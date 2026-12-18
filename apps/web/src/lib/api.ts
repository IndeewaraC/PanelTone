import type { ApiHealth } from "@paneltone/shared";
import { analysisStatusSchema, panelAnalysisResultSchema } from "@paneltone/shared";
import type { PanelAnalysisRequest } from "@paneltone/shared";

export async function getApiHealth(signal?: AbortSignal): Promise<ApiHealth> {
  const response = await fetch("/api/health", { ...(signal ? { signal } : {}) });
  if (!response.ok) throw new Error("PanelTone API is unavailable.");
  return response.json() as Promise<ApiHealth>;
}

export async function getAnalysisStatus(signal: AbortSignal) {
  const response = await fetch("/api/analysis/status", { signal });
  if (!response.ok) throw new Error("The local AI service is unavailable.");
  return analysisStatusSchema.parse(await response.json());
}

export async function analysePanel(input: PanelAnalysisRequest, signal: AbortSignal) {
  const response = await fetch("/api/analysis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
  const payload: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "The AI photo review failed. Please try again.";
    throw new Error(message);
  }
  return panelAnalysisResultSchema.parse(payload);
}
