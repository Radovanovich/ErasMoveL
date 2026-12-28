import { GenerateContentParameters, GenerateContentResponse, GoogleGenAI } from "@google/genai";

export type GeminiModelTier = "standard" | "lite";

const INVALID_MODEL_PATTERNS = [/^gemini-3\.5/i];

function isClearlyInvalidModelName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  return INVALID_MODEL_PATTERNS.some((re) => re.test(trimmed));
}

export function getGeminiModelCandidates(tier: GeminiModelTier = "standard"): string[] {
  const envModel = (process.env.GEMINI_MODEL || "").trim();
  const defaults =
    tier === "lite"
      ? ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"]
      : ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];

  const ordered: string[] = [];
  if (envModel && !isClearlyInvalidModelName(envModel)) {
    ordered.push(envModel);
  }
  for (const candidate of defaults) {
    if (!ordered.includes(candidate)) {
      ordered.push(candidate);
    }
  }
  return ordered;
}

function isNonTransientError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const errObj = err as { status?: unknown; code?: unknown; message?: unknown };
  const status = Number(errObj.status ?? errObj.code);
  const message = typeof errObj.message === "string" ? errObj.message : "";

  if (status === 401 || status === 403) return true;
  if (status === 400 && !/model.*(not found|not supported)/i.test(message)) {
    return true;
  }
  if (
    /\b(API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED)\b/i.test(message) ||
    (/\bINVALID_ARGUMENT\b/i.test(message) && !/model.*(not found|not supported)/i.test(message))
  ) {
    return true;
  }
  return false;
}

export async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, "model">,
  tier: GeminiModelTier = "standard"
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const candidates = getGeminiModelCandidates(tier);
  let lastError: unknown = null;

  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        ...params,
        model,
      });
      if (!response.text || !response.text.trim()) {
        throw new Error(`Gemini model "${model}" returned an empty response.`);
      }
      return { response, modelUsed: model };
    } catch (err) {
      lastError = err;
      if (isNonTransientError(err)) {
        break;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini model fallback exhausted.");
}
