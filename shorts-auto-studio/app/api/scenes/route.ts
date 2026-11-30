import { NextResponse } from "next/server";
import { getOpenAI, errorMessage } from "@/lib/server/keys";
import { chatJson, SCENE_SYSTEM } from "@/lib/server/llm";
import { demoKeywords } from "@/lib/server/demo";

export const runtime = "nodejs";

/** 규칙 기반 문장 분할 (LLM 실패 시/데모 모드 대체) */
function splitSentences(script: string): string[] {
  return script
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?。…])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function POST(req: Request) {
  const { script, stylePrompt } = (await req.json()) as { script: string; stylePrompt?: string };
  if (!script?.trim()) return NextResponse.json({ error: "대본이 비어 있습니다." }, { status: 400 });
  const client = getOpenAI(req);
  const fallback = () =>
    splitSentences(script).map((text) => ({
      text,
      imagePrompt: `A scene illustrating: "${text}"`,
      keywords: demoKeywords(text),
    }));
  if (!client) return NextResponse.json({ demo: true, scenes: fallback() });
  try {
    const data = await chatJson<{ scenes: { text: string; imagePrompt: string; keywords: string[] }[] }>(
      client,
      SCENE_SYSTEM,
      `화풍 참고(프롬프트에 넣지 말 것, 별도로 붙임): ${stylePrompt || "없음"}\n\n대본:\n${script}`,
      0.6,
    );
    const scenes = (data.scenes || [])
      .filter((s) => s.text?.trim())
      .map((s) => ({
        text: s.text.trim(),
        imagePrompt: s.imagePrompt || "",
        keywords: (s.keywords || []).filter((k) => k && s.text.includes(k)),
      }));
    return NextResponse.json({ demo: false, scenes: scenes.length ? scenes : fallback() });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}
