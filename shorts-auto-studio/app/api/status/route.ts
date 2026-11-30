import { NextResponse } from "next/server";
import { getKeys } from "@/lib/server/keys";
import { run, FFMPEG } from "@/lib/server/ffmpeg";

export const runtime = "nodejs";

/** 설정 화면용: 어떤 키/도구가 준비되었는지 (키 값 자체는 반환하지 않음) */
export async function GET(req: Request) {
  const k = getKeys(req);
  let ffmpeg = false;
  try {
    await run(FFMPEG(), ["-version"]);
    ffmpeg = true;
  } catch {}
  return NextResponse.json({
    openai: !!k.openai,
    elevenlabs: !!k.elevenlabs,
    fal: !!k.fal,
    envOpenai: !!process.env.OPENAI_API_KEY,
    envElevenlabs: !!process.env.ELEVENLABS_API_KEY,
    ffmpeg,
  });
}
