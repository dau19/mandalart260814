import { NextResponse } from "next/server";
import { jobs, startRender } from "@/lib/server/render";
import type { RenderRequest } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json()) as RenderRequest;
  if (!body.scenes?.length) return NextResponse.json({ error: "장면이 없습니다." }, { status: 400 });
  const job = startRender(body);
  return NextResponse.json({ jobId: job.id });
}

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  const job = jobs.get(id);
  if (!job) return NextResponse.json({ error: "작업을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json(job);
}
