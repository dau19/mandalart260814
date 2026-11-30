"use client";
import { useState } from "react";
import { Film, Loader2, Download, Package, CheckCircle2, Circle, Copy, FileText } from "lucide-react";
import { useStudio } from "@/lib/store";
import { exportPackage, renderVideo, useUi } from "@/lib/actions";
import { buildCues, buildSrt, sceneTimeline } from "@/lib/subtitles";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Switch } from "../ui/switch";
import { TabHeader } from "../tab-header";
import { DemoBanner } from "../demo-banner";
import { downloadBlob } from "@/lib/api";
import { fmtSec } from "@/lib/utils";

export function ExportTab() {
  const { scenes, renderUrl, renderOptions, set, subtitle, selectedStory, title } = useStudio();
  const busy = useUi((s) => s.busy);
  const notify = useUi((s) => s.notify);
  const [progress, setProgress] = useState<{ progress: number; step: string } | null>(null);

  const imgs = scenes.filter((s) => s.imageUrl).length;
  const auds = scenes.filter((s) => s.audioUrl).length;
  const total = sceneTimeline(scenes).at(-1)?.end ?? 0;
  const checks = [
    { ok: scenes.length > 0, label: `장면 분할 (${scenes.length}개)` },
    { ok: scenes.length > 0 && imgs === scenes.length, label: `장면 이미지 (${imgs}/${scenes.length})` },
    { ok: scenes.length > 0 && auds === scenes.length, label: `음성 (${auds}/${scenes.length})` },
    { ok: total > 0 && total <= 60, label: `총 길이 ${fmtSec(total)} (쇼츠 60초 이하 권장)` },
  ];

  const onRender = async () => {
    setProgress({ progress: 0, step: "렌더링 준비" });
    await renderVideo((j) => setProgress({ progress: j.progress, step: j.step }));
    setProgress(null);
  };

  const hashtags = ["shorts", "썰", "사연", ...(selectedStory?.tags ?? [])].map((t) => `#${t.replace(/\s/g, "")}`).join(" ");
  const description = `${title}\n\n${selectedStory?.summary ?? ""}\n\n${hashtags}`;

  return (
    <div>
      <TabHeader step={6} title="내보내기 & 편집" description="음성·이미지·자막을 9:16 세로 MP4(1080×1920)로 합성하거나, CapCut에서 편집할 에셋 패키지로 내보냅니다." />
      <DemoBanner />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Film className="h-4 w-4 text-primary" /> MP4 최종 렌더링
            </CardTitle>
            <CardDescription>FFmpeg로 1080×1920 · 30fps · H.264 영상을 만듭니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-1.5">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm">
                  {c.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                  <span className={c.ok ? "" : "text-muted-foreground"}>{c.label}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm">Ken Burns 줌 효과</div>
                <div className="text-[11px] text-muted-foreground">정지 이미지에 천천히 줌 인/아웃</div>
              </div>
              <Switch checked={renderOptions.kenBurns} onCheckedChange={(v) => set({ renderOptions: { ...renderOptions, kenBurns: v } })} />
            </div>
            {progress && (
              <div className="space-y-1">
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-primary transition-all" style={{ width: `${Math.round(progress.progress * 100)}%` }} />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{progress.step}</span>
                  <span>{Math.round(progress.progress * 100)}%</span>
                </div>
              </div>
            )}
            <Button className="w-full" size="lg" onClick={onRender} disabled={!scenes.length || busy.render}>
              {busy.render ? <Loader2 className="animate-spin" /> : <Film />} {renderUrl ? "다시 렌더링" : "MP4 렌더링 시작"}
            </Button>
            {renderUrl && !busy.render && (
              <Button asChild variant="secondary" className="w-full">
                <a href={`${renderUrl}?download=1`}>
                  <Download /> MP4 다운로드
                </a>
              </Button>
            )}
            {auds < scenes.length && (
              <p className="text-[11px] text-amber-400">음성이 없는 장면은 무음으로, 글자 수 기준 길이로 렌더링됩니다.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-4 w-4 text-primary" /> CapCut 에셋 패키지
            </CardTitle>
            <CardDescription>외부 편집기에서 세부 편집할 수 있도록 소스 파일을 zip으로 묶습니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-background/50 p-3 font-mono text-[11px] leading-5 text-muted-foreground">
              shorts-assets.zip<br />
              ├ images/ 01.png, 02.png …<br />
              ├ audio/ 01.mp3, 02.mp3 …<br />
              ├ subtitles/ captions.srt · styled.ass<br />
              ├ fonts/ (선택한 자막 폰트)<br />
              ├ timeline.csv · project.json<br />
              └ README_CapCut.txt
            </div>
            <Button className="w-full" size="lg" variant="outline" onClick={() => exportPackage()} disabled={!scenes.length || busy.package}>
              {busy.package ? <Loader2 className="animate-spin" /> : <Package />} 에셋 패키지 다운로드 (.zip)
            </Button>
            <Button
              className="w-full"
              variant="ghost"
              disabled={!scenes.length}
              onClick={() => downloadBlob(new Blob(["﻿" + buildSrt(buildCues(scenes, subtitle))], { type: "text/plain" }), "captions.srt")}
            >
              <FileText /> 자막만 받기 (.srt)
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">업로드용 제목 · 설명 · 해시태그</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="whitespace-pre-wrap rounded-lg border bg-background/50 p-3 text-xs leading-5">{description}</pre>
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() => navigator.clipboard.writeText(description).then(() => notify("info", "클립보드에 복사했습니다."))}
          >
            <Copy /> 복사
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
