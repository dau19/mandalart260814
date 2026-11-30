import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getOpenAI, errorMessage } from "@/lib/server/keys";
import { chatJson, STORY_SYSTEM } from "@/lib/server/llm";
import { DEMO_STORIES } from "@/lib/server/demo";
import type { Story } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { topic?: string; category?: string; count?: number; exclude?: string[] };
  const count = Math.min(Math.max(body.count ?? 6, 1), 10);
  const client = getOpenAI(req);
  if (!client) {
    const stories = DEMO_STORIES.map((s) => ({ ...s, id: crypto.randomUUID() }));
    return NextResponse.json({ demo: true, stories });
  }
  try {
    const user = [
      `바이럴 가능성이 높은 커뮤니티 사연 ${count}개를 만들어줘.`,
      body.category && body.category !== "전체" ? `카테고리: ${body.category}` : "카테고리는 다양하게 섞어줘.",
      body.topic ? `참고 키워드/주제: ${body.topic}` : "",
      body.exclude?.length ? `다음 제목과는 겹치지 않게: ${body.exclude.join(" / ")}` : "",
      "viralScore 높은 순으로 정렬해줘.",
    ].filter(Boolean).join("\n");
    const data = await chatJson<{ stories: Omit<Story, "id">[] }>(client, STORY_SYSTEM, user, 1.0);
    const stories: Story[] = (data.stories || []).map((s) => ({
      id: crypto.randomUUID(),
      title: s.title ?? "",
      category: s.category ?? "",
      hook: s.hook ?? "",
      summary: s.summary ?? "",
      outline: Array.isArray(s.outline) ? s.outline : [],
      viralScore: Number(s.viralScore) || 0,
      tags: Array.isArray(s.tags) ? s.tags : [],
    }));
    return NextResponse.json({ demo: false, stories });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}
