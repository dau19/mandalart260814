import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const DATA_DIR = path.join(process.cwd(), ".data");
export const ASSET_DIR = path.join(DATA_DIR, "assets");
export const RENDER_DIR = path.join(DATA_DIR, "renders");
export const FONT_DIR = path.join(process.cwd(), "public", "fonts");

export function safeId(id: string): string {
  const clean = String(id || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!clean) throw new Error("잘못된 projectId");
  return clean.slice(0, 64);
}

export async function projectDir(projectId: string) {
  const dir = path.join(ASSET_DIR, safeId(projectId));
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export function newFileName(prefix: string, ext: string) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
}

/** 파일을 저장하고 브라우저에서 접근 가능한 URL을 돌려줍니다. */
export async function saveAsset(projectId: string, prefix: string, ext: string, data: Buffer) {
  const dir = await projectDir(projectId);
  const name = newFileName(prefix, ext);
  await fs.writeFile(path.join(dir, name), data);
  return { name, url: assetUrl(projectId, name), filePath: path.join(dir, name) };
}

export function assetUrl(projectId: string, name: string) {
  return `/api/assets/${safeId(projectId)}/${encodeURIComponent(name)}`;
}

/** /api/assets/<project>/<file> URL → 로컬 파일 경로 (경로 탈출 방지) */
export function assetPathFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  const m = url.match(/^\/api\/assets\/([a-z0-9-]+)\/([^/?#]+)/);
  if (!m) return null;
  const name = decodeURIComponent(m[2]);
  if (name.includes("/") || name.includes("\\") || name.startsWith(".")) return null;
  return path.join(ASSET_DIR, m[1], name);
}

export async function exists(p: string) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}
