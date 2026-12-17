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
      return { response, modelUsed: model };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini model fallback exhausted.");
}
