import "server-only";
import OpenAI from "openai";

/**
 * API 키는 (1) 요청 헤더(설정 화면에서 입력, 브라우저 localStorage 보관) → (2) 환경 변수 순으로 찾습니다.
 * 코드에 키를 하드코딩하지 않습니다.
 */
export function getKeys(req: Request) {
  const h = req.headers;
  return {
    openai: h.get("x-openai-key")?.trim() || process.env.OPENAI_API_KEY || "",
    elevenlabs: h.get("x-elevenlabs-key")?.trim() || process.env.ELEVENLABS_API_KEY || "",
    fal: h.get("x-fal-key")?.trim() || process.env.FAL_KEY || "",
  };
}

export function getOpenAI(req: Request): OpenAI | null {
  const { openai } = getKeys(req);
  if (!openai) return null;
  return new OpenAI({ apiKey: openai });
}

export const TEXT_MODEL = () => process.env.OPENAI_TEXT_MODEL || "gpt-4o";
export const IMAGE_MODEL = () => process.env.OPENAI_IMAGE_MODEL || "dall-e-3";
export const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL || "tts-1-hd";

export function errorMessage(e: unknown): string {
  if (e && typeof e === "object") {
    const anyE = e as { status?: number; message?: string; error?: { message?: string } };
    const msg = anyE.error?.message || anyE.message || String(e);
    return anyE.status ? `[${anyE.status}] ${msg}` : msg;
  }
  return String(e);
}
