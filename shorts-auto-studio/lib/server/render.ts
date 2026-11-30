import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { FFMPEG, run } from "./ffmpeg";
import { assetPathFromUrl, exists, FONT_DIR, RENDER_DIR } from "./storage";
import { buildAss, buildCues, FPS, sceneTimeline } from "../subtitles";
import type { RenderRequest } from "../types";

export interface RenderJob {
  id: string;
  status: "queued" | "running" | "done" | "error";
  progress: number; // 0~1
  step: string;
  file?: string;
  url?: string;
  error?: string;
  createdAt: number;
}

// 개발 서버 핫리로드에도 유지되도록 globalThis 에 보관
const g = globalThis as unknown as { __renderJobs?: Map<string, RenderJob> };
export const jobs: Map<string, RenderJob> = g.__renderJobs ?? (g.__renderJobs = new Map());

export function startRender(req: RenderRequest): RenderJob {
  const job: RenderJob = { id: crypto.randomUUID(), status: "queued", progress: 0, step: "대기 중", createdAt: Date.now() };
  jobs.set(job.id, job);
  doRender(job, req).catch((e) => {
    job.status = "error";
    job.error = e instanceof Error ? e.message : String(e);
  });
  return job;
}

/** ffmpeg 필터 인자 안에서 쓰는 경로 이스케이프 */
function filterPath(p: string) {
  return p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

async function doRender(job: RenderJob, req: RenderRequest) {
  job.status = "running";
  const { scenes, subtitle, options } = req;
  if (!scenes.length) throw new Error("장면이 없습니다.");
  const work = path.join(RENDER_DIR, `work-${job.id}`);
  await fs.mkdir(work, { recursive: true });
  const timeline = sceneTimeline(scenes);
  const total = timeline[timeline.length - 1].end;

  // 1) 장면별 영상 클립 (Ken Burns 줌 효과)
  const clipList: string[] = [];
  for (let i = 0; i < scenes.length; i++) {
    job.step = `장면 ${i + 1}/${scenes.length} 영상 클립 생성`;
    job.progress = (i / scenes.length) * 0.6;
    const s = scenes[i];
    const frames = Math.round(timeline[i].duration * FPS);
    const img = assetPathFromUrl(s.imageUrl);
    const clip = path.join(work, `clip-${String(i).padStart(3, "0")}.mp4`);
    const hasImg = img && (await exists(img));
    const zoomIn = i % 2 === 0;
    const zexpr = zoomIn ? `min(1+0.10*on/${frames},1.10)` : `max(1.10-0.10*on/${frames},1.0)`;
    const vf = [
      "scale=1080:1920:force_original_aspect_ratio=increase",
      "crop=1080:1920",
      "setsar=1",
      options.kenBurns
        ? `scale=2160:3840,zoompan=z='${zexpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=${FPS}`
        : `fps=${FPS}`,
      "format=yuv420p",
    ].join(",");
    const input = hasImg
      ? ["-loop", "1", "-framerate", String(FPS), "-i", img!]
      : ["-f", "lavfi", "-i", `color=c=0x111111:s=1080x1920:r=${FPS}`];
    await run(FFMPEG(), [
      "-y", ...input,
      "-vf", vf,
      "-frames:v", String(frames),
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
      clip,
    ]);
    clipList.push(clip);
  }
  const concatTxt = path.join(work, "clips.txt");
  await fs.writeFile(concatTxt, clipList.map((c) => `file '${c.replace(/'/g, "'\\''")}'`).join("\n"));

  // 2) 오디오: 장면별 음성을 장면 길이에 정확히 맞춰 이어붙이기
  job.step = "음성 트랙 합성";
  job.progress = 0.65;
  const audioOut = path.join(work, "voice.m4a");
  const aInputs: string[] = [];
  const aFilters: string[] = [];
  for (let i = 0; i < scenes.length; i++) {
    const a = assetPathFromUrl(scenes[i].audioUrl);
    if (a && (await exists(a))) aInputs.push("-i", a);
    else aInputs.push("-f", "lavfi", "-t", "0.1", "-i", "anullsrc=r=44100:cl=stereo");
    aFilters.push(
      `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,apad,atrim=0:${timeline[i].duration.toFixed(4)}[a${i}]`,
    );
  }
  const concatIn = scenes.map((_, i) => `[a${i}]`).join("");
  await run(FFMPEG(), [
    "-y", ...aInputs,
    "-filter_complex", `${aFilters.join(";")};${concatIn}concat=n=${scenes.length}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[out]`,
    "-map", "[out]", "-c:a", "aac", "-b:a", "192k", audioOut,
  ]);

  // 3) 자막(ASS) 생성
  job.step = "자막 생성";
  job.progress = 0.7;
  const cues = buildCues(scenes, subtitle);
  const assFile = path.join(work, "subs.ass");
  await fs.writeFile(
    assFile,
    buildAss(cues, subtitle, { title: options.titleOverlay ? req.title : undefined, totalDuration: total }),
  );

  // 4) 최종 합성
  job.step = "최종 MP4 인코딩";
  const outName = `shorts-${Date.now()}.mp4`;
  const outFile = path.join(RENDER_DIR, outName);
  const totalUs = total * 1_000_000;
  await run(
    FFMPEG(),
    [
      "-y",
      "-f", "concat", "-safe", "0", "-i", concatTxt,
      "-i", audioOut,
      "-vf", `ass='${filterPath(assFile)}':fontsdir='${filterPath(FONT_DIR)}'`,
      "-map", "0:v", "-map", "1:a",
      "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", String(FPS),
      "-c:a", "aac", "-b:a", "192k",
      "-movflags", "+faststart", "-shortest",
      "-progress", "pipe:2",
      outFile,
    ],
    {
      onStderr: (s) => {
        const m = s.match(/out_time_us=(\d+)/g);
        if (m) {
          const us = parseInt(m[m.length - 1].split("=")[1], 10);
          job.progress = 0.72 + Math.min(us / totalUs, 1) * 0.27;
        }
      },
    },
  );
  await fs.rm(work, { recursive: true, force: true });
  job.status = "done";
  job.progress = 1;
  job.step = "완료";
  job.file = outName;
  job.url = `/api/renders/${outName}`;
}
