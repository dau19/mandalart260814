import { NextResponse } from "next/server";
import { getKeys, errorMessage } from "@/lib/server/keys";

export const runtime = "nodejs";

/** 내 ElevenLabs 계정의 보이스 목록 */
export async function GET(req: Request) {
  const { elevenlabs } = getKeys(req);
  if (!elevenlabs) return NextResponse.json({ voices: [] });
  try {
    const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": elevenlabs } });
    if (!r.ok) throw new Error(`ElevenLabs 오류 ${r.status}`);
    const j = (await r.json()) as { voices: { voice_id: string; name: string; labels?: Record<string, string> }[] };
    return NextResponse.json({
      voices: j.voices.map((v) => ({
        id: v.voice_id,
        label: `${v.name}${v.labels?.gender ? ` (${v.labels.gender})` : ""}`,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e), voices: [] }, { status: 500 });
  }
}
