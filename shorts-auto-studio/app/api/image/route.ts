import { NextResponse } from "next/server";
import path from "node:path";
import { getKeys, getOpenAI, errorMessage, IMAGE_MODEL } from "@/lib/server/keys";
import { saveAsset, projectDir, newFileName, assetUrl } from "@/lib/server/storage";
import { makePlaceholderImage } from "@/lib/server/ffmpeg";

export const runtime = "nodejs";
export const maxDuration = 120;

type Provider = "openai" | "flux";

export async function POST(req: Request) {
  const { projectId, prompt, stylePrompt, seed, provider } = (await req.json()) as {
    projectId: string;
    prompt: string;
    stylePrompt?: string;
    seed?: number;
    provider?: Provider;
  };
  const fullPrompt = [stylePrompt, prompt, "vertical 9:16 composition, no text, no letters, no captions, no watermark"]
    .filter(Boolean)
    .join(". ");
  const keys = getKeys(req);

  try {
    // ── Flux (fal.ai) ──
    if (provider === "flux") {
      if (!keys.fal) throw new Error("Flux를 쓰려면 설정에서 FAL API 키를 입력하세요.");
      const r = await fetch("https://fal.run/fal-ai/flux/schnell", {
        method: "POST",
        headers: { Authorization: `Key ${keys.fal}`, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: fullPrompt, image_size: "portrait_16_9", num_images: 1 }),
      });
      if (!r.ok) throw new Error(`Flux 오류 ${r.status}: ${await r.text()}`);
      const j = (await r.json()) as { images?: { url: string }[] };
      const url = j.images?.[0]?.url;
      if (!url) throw new Error("Flux 응답에 이미지가 없습니다.");
      const img = Buffer.from(await (await fetch(url)).arrayBuffer());
      const saved = await saveAsset(projectId, "img", url.endsWith(".png") ? "png" : "jpg", img);
      return NextResponse.json({ demo: false, url: saved.url });
    }

    // ── OpenAI (DALL-E 3 / gpt-image) ──
    const client = getOpenAI(req);
    if (!client) {
      const dir = await projectDir(projectId);
      const name = newFileName("demo-img", "png");
      await makePlaceholderImage(path.join(dir, name), seed ?? Math.floor(Math.random() * 100));
      return NextResponse.json({ demo: true, url: assetUrl(projectId, name) });
    }
    const model = IMAGE_MODEL();
    const isGptImage = model.startsWith("gpt-image");
    const res = await client.images.generate({
      model,
      prompt: fullPrompt.slice(0, 3900),
      n: 1,
      size: (isGptImage ? "1024x1536" : "1024x1792") as "1024x1792",
      ...(isGptImage ? {} : { response_format: "b64_json" as const, quality: "standard" as const }),
    });
    const b64 = res.data?.[0]?.b64_json;
    let buf: Buffer;
    if (b64) buf = Buffer.from(b64, "base64");
    else if (res.data?.[0]?.url) buf = Buffer.from(await (await fetch(res.data[0].url!)).arrayBuffer());
    else throw new Error("이미지 응답이 비어 있습니다.");
    const saved = await saveAsset(projectId, "img", "png", buf);
    return NextResponse.json({ demo: false, url: saved.url, revisedPrompt: res.data?.[0]?.revised_prompt });
  } catch (e) {
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}
