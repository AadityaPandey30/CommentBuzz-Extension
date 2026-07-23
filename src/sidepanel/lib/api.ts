import { getToken, clearSession } from "./storage";
import type {
  ExtractedPost,
  PositioningSettings,
  PostAnalysisResult,
  GenerateCommentsResponse,
  BrainDigestResponse,
} from "./types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, authed = true): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  if (authed) {
    const token = await getToken();
    if (!token) throw new ApiError("Not signed in", 401);
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401) await clearSession();
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }

  return data as T;
}

export function login(email: string, password: string) {
  return request<{ token: string; email: string }>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
    false
  );
}

export function register(email: string, password: string) {
  return request<{ token: string; email: string }>(
    "/api/auth/register",
    { method: "POST", body: JSON.stringify({ email, password }) },
    false
  );
}

export function getSettings() {
  return request<PositioningSettings>("/api/settings");
}

export function saveSettings(settings: PositioningSettings) {
  return request<PositioningSettings>("/api/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export function analyzePost(post: ExtractedPost) {
  return request<{ postHash: string; analysis: PostAnalysisResult }>("/api/analyze", {
    method: "POST",
    body: JSON.stringify(post),
  });
}

export function generateComments(params: {
  postHash: string;
  post: ExtractedPost;
  analysis: PostAnalysisResult;
  strategy?: string;
}) {
  return request<GenerateCommentsResponse>("/api/generate-comments", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export function getBrainDigest() {
  return request<BrainDigestResponse>("/api/brain");
}

export function refreshBrainDigest() {
  return request<BrainDigestResponse & { processedCount: number }>("/api/brain/refresh", {
    method: "POST",
  });
}

export function brainDashboardUrl() {
  return `${BASE_URL}/brain`;
}
