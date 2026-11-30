"use client";
import { useState } from "react";
import { Loader2, RefreshCw, Scissors, Timer, Type } from "lucide-react";
import { useStudio } from "@/lib/store";
import { generateAllImages, splitScenes, useUi, writeScript } from "@/lib/actions";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Textarea, Label, NativeSelect, Input } from "../ui/input";
import { Slider } from "../ui/slider";
import { Badge } from "../ui/badge";
import { TabHeader } from "../tab-header";
import { DemoBanner } from "../demo-banner";

const TONES = ["썰 푸는 친근한 말투", "차분한 다큐 내레이션", "흥분한 사이다 말투", "소름 돋는 미스터리 톤", "유머러스한 예능 톤"];
const CHARS_PER_SEC = 6.2; // 한국어 쇼츠 내레이션 평균 (1.0x)

export function ScriptTab() {
  const { selectedStory, script, setScript, voice, scenes, setTab, title, set } = useStudio();
  const busy = useUi((s) => s.busy);
  const [tone, setTone] = useState(TONES[0]);
  const [length, setLength] = useState(50);

  const chars = script.replace(/\s/g, "").length;
  const est = chars / (CHARS_PER_SEC * voice.speed);
  const lines = script.split("\n").filter((l) => l.trim()).length;
  const inRange = est >= 40 && est <= 60;

  const onSplit = async () => {
    if (scenes.length && !confirm("기존 장면(이미지·음성)이 새로 분할된 장면으로 교체됩니다. 계속할까요?")) return;
    const ok = await splitScenes();
    if (ok) {
      setTab("images");
      generateAllImages();
    }
  };

  return (
    <div>
      <TabHeader step={2} title="대본" description="선택한 사연으로 40~60초 쇼츠 대본(후킹 → 전개 → 결말)을 작성하고 자유롭게 수정하세요.">
        <Button size="lg" onClick={onSplit} disabled={!script.trim() || busy.scenes || busy.script}>
          {busy.scenes ? <Loader2 className="animate-spin" /> : <Scissors />} 장면 분할 및 이미지 생성
        </Button>
      </TabHeader>
      <DemoBanner />

      {selectedStory ? (
        <Card className="mb-5">
          <CardContent className="flex items-start gap-4 pt-5">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2">
                <Badge variant="secondary">{selectedStory.category}</Badge>
                <span className="text-xs text-muted-foreground">선택한 사연</span>
              </div>
              <div className="font-semibold">{selectedStory.title}</div>
              <div className="mt-1 text-sm text-muted-foreground">{selectedStory.summary}</div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="mb-5 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          선택한 사연이 없습니다. 1단계에서 사연을 고르거나, 아래 에디터에 대본을 직접 붙여넣어도 됩니다.
        </div>
      )}

      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <div className="space-y-1">
          <Label>영상 제목 (상단 타이틀)</Label>
          <Input value={title} onChange={(e) => set({ title: e.target.value })} placeholder="쇼츠 제목" />
        </div>
        <div className="space-y-1">
          <Label>말투 / 톤</Label>
          <NativeSelect value={tone} onChange={(e) => setTone(e.target.value)}>
            {TONES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <Label>목표 길이: {length}초</Label>
          <div className="flex h-9 items-center">
            <Slider min={40} max={60} step={5} value={[length]} onValueChange={([v]) => setLength(v)} />
          </div>
        </div>
      </div>

      <div className="relative">
        {busy.script && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-md bg-background/70 text-sm">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> AI가 대본을 쓰는 중...
          </div>
        )}
        <Textarea
          className="min-h-[420px] resize-y font-mono text-[15px] leading-7"
          placeholder={"한 줄에 한 문장씩 작성하세요.\n첫 줄은 시청자를 붙잡는 후킹 멘트로!"}
          value={script}
          onChange={(e) => setScript(e.target.value)}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Type className="h-3.5 w-3.5" /> {chars}자 · {lines}문장
          </span>
          <span className={`flex items-center gap-1 ${chars === 0 ? "" : inRange ? "text-emerald-400" : "text-amber-400"}`}>
            <Timer className="h-3.5 w-3.5" /> 예상 {est.toFixed(0)}초 ({voice.speed.toFixed(2)}x 기준)
            {chars > 0 && !inRange && (est < 40 ? " · 조금 짧아요" : " · 60초를 넘어요")}
          </span>
        </div>
        <Button variant="outline" size="sm" disabled={!selectedStory || busy.script} onClick={() => selectedStory && writeScript(selectedStory, { tone, length })}>
          {busy.script ? <Loader2 className="animate-spin" /> : <RefreshCw />} 대본 다시 쓰기
        </Button>
      </div>
    </div>
  );
}
