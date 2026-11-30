import { NextResponse } from "next/server";
import { saveAsset } from "@/lib/server/storage";
import { errorMessage } from "@/lib/server/keys";

export const runtime = "nodejs";

const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const projectId = String(form.get("projectId") || "");
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });
    const ext = ALLOWED[file.type];
    if (!ext) return NextResponse.json({ error: `지원하지 않는 형식: ${file.type}` }, { status: 400 });
    if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: "25MB 이하 파일만 가능합니다." }, { status: 400 });
    const saved = await saveAsset(projectId, "upload", ext, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ url: saved.url });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}
