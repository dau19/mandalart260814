import { NextResponse } from "next/server";
import { getOpenAI, errorMessage } from "@/lib/server/keys";
import { chatJson, SCRIPT_SYSTEM } from "@/lib/server/llm";
import { DEMO_SCRIPT } from "@/lib/server/demo";
import type { Story } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { story, tone, length } = (await req.json()) as { story: Story; tone?: string; length?: number };
  const client = getOpenAI(req);
  if (!client) return NextResponse.json({ demo: true, script: DEMO_SCRIPT });
  try {
    const user = [
      `제목: ${story.title}`,
      `카테고리: ${story.category}`,
      `후킹: ${story.hook}`,
      `요약: ${story.summary}`,
      `아웃라인:\n${story.outline.map((o, i) => `${i + 1}. ${o}`).join("\n")}`,
      tone ? `말투/톤: ${tone}` : "",
      `목표 길이: 약 ${length ?? 50}초`,
    ].filter(Boolean).join("\n");
    const data = await chatJson<{ script: string }>(client, SCRIPT_SYSTEM, user, 0.85);
    return NextResponse.json({ demo: false, script: (data.script || "").trim() });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}
