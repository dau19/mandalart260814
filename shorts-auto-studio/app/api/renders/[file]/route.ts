import fs from "node:fs/promises";
import path from "node:path";
import { RENDER_DIR } from "@/lib/server/storage";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: { file: string } }) {
  const name = params.file;
  if (!/^shorts-\d+\.mp4$/.test(name)) return new Response("Not found", { status: 404 });
  try {
    const data = await fs.readFile(path.join(RENDER_DIR, name));
    const download = new URL(req.url).searchParams.has("download");
    return new Response(data, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(data.length),
        ...(download ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
