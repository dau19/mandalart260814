import { NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";
import { getKeys, getOpenAI, errorMessage, TTS_MODEL } from "@/lib/server/keys";
import { projectDir, newFileName, assetUrl } from "@/lib/server/storage";
import { changeTempo, makeSilence, probeDuration } from "@/lib/server/ffmpeg";
import type { VoiceSettings } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const { projectId, text, voice } = (await req.json()) as { projectId: string; text: string; voice: VoiceSettings };
  if (!text?.trim()) return NextResponse.json({ error: "텍스트가 비어 있습니다." }, { status: 400 });
  const speed = Math.min(Math.max(voice.speed || 1, 0.5), 2);
  const dir = await projectDir(projectId);
  const name = newFileName("voice", "mp3");
  const out = path.join(dir, name);
  const keys = getKeys(req);

  try {
    let demo = false;
    if (voice.provider === "elevenlabs") {
      if (!keys.elevenlabs) throw new Error("ElevenLabs API 키가 없습니다. 설정에서 입력하세요.");
      const r = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: { "xi-api-key": keys.elevenlabs, "Content-Type": "application/json", Accept: "audio/mpeg" },
          body: JSON.stringify({
            text,
            model_id: process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2",
            voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true },
          }),
        },
      );
      if (!r.ok) throw new Error(`ElevenLabs 오류 ${r.status}: ${(await r.text()).slice(0, 300)}`);
      const raw = Buffer.from(await r.arrayBuffer());
      if (Math.abs(speed - 1) < 0.01) await fs.writeFile(out, raw);
      else {
        const tmp = out.replace(/\.mp3$/, ".raw.mp3");
        await fs.writeFile(tmp, raw);
        await changeTempo(tmp, out, speed); // 피치 유지하며 배속
        await fs.unlink(tmp).catch(() => {});
      }
    } else {
      const client = getOpenAI(req);
      if (!client) {
        // 데모: 글자 수 기반 길이의 무음 오디오
        demo = true;
        await makeSilence(out, Math.max(1.2, (text.replace(/\s/g, "").length * 0.19) / speed));
      } else {
        const res = await client.audio.speech.create({
          model: TTS_MODEL(),
          voice: voice.voiceId as "onyx",
          input: text,
          speed, // OpenAI TTS 는 서버에서 배속 지원 (0.25~4.0)
          response_format: "mp3",
        });
        await fs.writeFile(out, Buffer.from(await res.arrayBuffer()));
      }
    }
    const duration = await probeDuration(out);
    return NextResponse.json({ demo, url: assetUrl(projectId, name), duration });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}
