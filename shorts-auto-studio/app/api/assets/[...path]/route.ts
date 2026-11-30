import fs from "node:fs/promises";
import path from "node:path";
import { ASSET_DIR, safeId } from "@/lib/server/storage";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
  mp3: "audio/mpeg", wav: "audio/wav",
};

export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
  const [project, ...rest] = params.path;
  const name = decodeURIComponent(rest.join("/"));
  if (!project || !name || name.includes("/") || name.includes("\\") || name.startsWith(".")) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const file = path.join(ASSET_DIR, safeId(project), name);
    const data = await fs.readFile(file);
    const ext = name.split(".").pop()!.toLowerCase();
    return new Response(data, {
      headers: { "Content-Type": TYPES[ext] || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
