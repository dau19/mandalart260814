import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { assetPathFromUrl, exists } from "@/lib/server/storage";
import { buildAss, buildCues, buildSrt, sceneTimeline } from "@/lib/subtitles";
import type { RenderRequest } from "@/lib/types";

export const runtime = "nodejs";

/**
 * CapCut 등 외부 편집기용 에셋 패키지 (zip)
 *  images/ 01.png ...       장면 이미지 (순서대로)
 *  audio/  01.mp3 ...       장면별 음성
 *  subtitles/ captions.srt  CapCut '자막 가져오기'로 바로 불러오기
 *  subtitles/ styled.ass    스타일 포함 자막 (FFmpeg/Aegisub)
 *  timeline.csv / project.json  장면별 시작·끝 시간
 */
export async function POST(req: Request) {
  const body = (await req.json()) as RenderRequest & { script?: string };
  const { scenes, subtitle } = body;
  const zip = new JSZip();
  const timeline = sceneTimeline(scenes);
  const pad = (n: number) => String(n + 1).padStart(2, "0");

  for (let i = 0; i < scenes.length; i++) {
    const img = assetPathFromUrl(scenes[i].imageUrl);
    if (img && (await exists(img))) zip.file(`images/${pad(i)}${path.extname(img)}`, await fs.readFile(img));
    const au = assetPathFromUrl(scenes[i].audioUrl);
    if (au && (await exists(au))) zip.file(`audio/${pad(i)}${path.extname(au)}`, await fs.readFile(au));
  }
  const cues = buildCues(scenes, subtitle);
  zip.file("subtitles/captions.srt", "﻿" + buildSrt(cues));
  zip.file("subtitles/styled.ass", buildAss(cues, subtitle, { title: body.title, totalDuration: timeline.at(-1)?.end }));
  zip.file(
    "timeline.csv",
    "﻿" +
      ["장면,시작(초),끝(초),길이(초),이미지,음성,대사"]
        .concat(
          scenes.map((s, i) =>
            [pad(i), timeline[i].start.toFixed(2), timeline[i].end.toFixed(2), timeline[i].duration.toFixed(2),
              s.imageUrl ? `images/${pad(i)}` : "", s.audioUrl ? `audio/${pad(i)}` : "", `"${s.text.replace(/"/g, '""')}"`].join(","),
          ),
        )
        .join("\n"),
  );
  zip.file(
    "project.json",
    JSON.stringify(
      {
        title: body.title,
        resolution: "1080x1920",
        fps: 30,
        subtitleStyle: subtitle,
        scenes: scenes.map((s, i) => ({ index: i + 1, text: s.text, keywords: s.keywords, imagePrompt: s.imagePrompt, ...timeline[i] })),
        script: body.script,
      },
      null,
      2,
    ),
  );
  for (const f of ["BlackHanSans-Regular.ttf", "DoHyeon-Regular.ttf", "Jua-Regular.ttf", "GothicA1-Black.ttf", "NanumGothic-ExtraBold.ttf"]) {
    const p = path.join(process.cwd(), "public", "fonts", f);
    if (f.startsWith(subtitle.font.replace(/\s/g, "")) && (await exists(p))) zip.file(`fonts/${f}`, await fs.readFile(p));
  }
  zip.file(
    "README_CapCut.txt",
    `[CapCut에서 편집하는 방법]
1. CapCut 새 프로젝트 → 비율 9:16 선택
2. images 폴더 이미지를 01번부터 순서대로 타임라인에 추가
3. audio 폴더 음성을 01번부터 순서대로 오디오 트랙에 추가
4. 각 이미지 길이를 timeline.csv 의 '길이(초)'에 맞추기 (음성 길이와 동일)
5. 텍스트 → 자막 가져오기(로컬 자막) → subtitles/captions.srt 선택
6. fonts 폴더의 폰트를 PC에 설치하면 동일한 폰트로 자막 스타일 적용 가능

* styled.ass 는 Aegisub / FFmpeg 용 스타일 자막입니다.
`,
  );
  const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="shorts-assets-${Date.now()}.zip"`,
    },
  });
}
