"use client";
import { useRef } from "react";
import { Loader2, RefreshCw, Upload, Wand2, ImageIcon, AlertTriangle, ArrowRight, Trash2, Plus } from "lucide-react";
import { makeScene, useStudio } from "@/lib/store";
import { generateAllImages, generateImage, useUi } from "@/lib/actions";
import { uploadFile } from "@/lib/api";
import { IMAGE_STYLE_PRESETS } from "@/lib/presets";
import type { Scene } from "@/lib/types";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Textarea, Label, NativeSelect, Input } from "../ui/input";
import { TabHeader } from "../tab-header";
import { DemoBanner } from "../demo-banner";
import { cn } from "@/lib/utils";

export function ImagesTab() {
  const { scenes, imageStyle, set, setTab, imageProvider, setScenes } = useStudio();
  const busy = useUi((s) => s.busy);
  const doneCount = scenes.filter((s) => s.imageUrl).length;
  const presetId = IMAGE_STYLE_PRESETS.find((p) => p.prompt === imageStyle.stylePrompt)?.id ?? "custom";

  return (
    <div>
      <TabHeader step={3} title="장면 이미지" description="장면마다 어울리는 AI 이미지를 생성합니다. 프롬프트를 고쳐 재생성하거나 직접 업로드할 수 있어요.">
        <Button variant="outline" onClick={() => generateAllImages(false)} disabled={!scenes.length || busy.images}>
          <RefreshCw /> 전체 재생성
        </Button>
        <Button onClick={() => (doneCount < scenes.length ? generateAllImages(true) : setTab("voice"))} disabled={!scenes.length || busy.images}>
          {busy.images ? <Loader2 className="animate-spin" /> : doneCount < scenes.length ? <Wand2 /> : <ArrowRight />}
          {doneCount < scenes.length ? `빈 장면 생성 (${doneCount}/${scenes.length})` : "다음: 음성 만들기"}
        </Button>
      </TabHeader>
      <DemoBanner />

      <div className="mb-5 grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-[180px_160px_1fr]">
        <div className="space-y-1">
          <Label>화풍</Label>
          <NativeSelect
            value={presetId}
            onChange={(e) => {
              const p = IMAGE_STYLE_PRESETS.find((x) => x.id === e.target.value);
              if (p) set({ imageStyle: { stylePrompt: p.prompt } });
            }}
          >
            {IMAGE_STYLE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
            <option value="custom">직접 입력</option>
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <Label>이미지 엔진</Label>
          <NativeSelect value={imageProvider} onChange={(e) => set({ imageProvider: e.target.value as "openai" | "flux" })}>
            <option value="openai">OpenAI DALL-E 3</option>
            <option value="flux">Flux (fal.ai)</option>
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <Label>공통 스타일 프롬프트 (모든 장면에 적용)</Label>
          <Input value={imageStyle.stylePrompt} onChange={(e) => set({ imageStyle: { stylePrompt: e.target.value } })} />
        </div>
      </div>

      {scenes.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          <ImageIcon className="mx-auto mb-3 h-8 w-8 text-primary/60" />
          2단계 대본에서 &quot;장면 분할 및 이미지 생성&quot;을 눌러주세요.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {scenes.map((s, i) => (
            <SceneCard key={s.id} scene={s} index={i} />
          ))}
          <button
            onClick={() => setScenes([...scenes, makeScene({ text: "새 장면 문장" })])}
            className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus className="h-5 w-5" /> 장면 추가
          </button>
        </div>
      )}
    </div>
  );
}

function SceneCard({ scene, index }: { scene: Scene; index: number }) {
  const { updateScene, projectId, scenes, setScenes, set, previewSceneIndex } = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);
  const loading = scene.imageStatus === "loading";

  const onUpload = async (f?: File) => {
    if (!f) return;
    updateScene(scene.id, { imageStatus: "loading" });
    try {
      const url = await uploadFile(projectId, f);
      updateScene(scene.id, { imageUrl: url, imageStatus: "done", imageError: undefined });
    } catch (e) {
      updateScene(scene.id, { imageStatus: "error", imageError: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <Card className={cn("overflow-hidden", previewSceneIndex === index && "ring-1 ring-primary")}>
      <div
        className="relative aspect-[9/16] max-h-[340px] w-full cursor-pointer bg-secondary"
        onClick={() => set({ previewSceneIndex: index })}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onUpload(e.dataTransfer.files?.[0]);
        }}
      >
        {scene.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={scene.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}
        {scene.imageStatus === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/70 p-3 text-center text-xs text-red-300">
            <AlertTriangle className="h-5 w-5" />
            {scene.imageError}
          </div>
        )}
        {!scene.imageUrl && !loading && scene.imageStatus !== "error" && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">이미지 없음 · 드래그해서 업로드</div>
        )}
        <div className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs font-bold">#{index + 1}</div>
        <button
          className="absolute right-2 top-2 rounded bg-black/70 p-1 text-muted-foreground hover:text-red-400"
          title="장면 삭제"
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`장면 #${index + 1}을 삭제할까요?`)) setScenes(scenes.filter((x) => x.id !== scene.id));
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="space-y-2 p-3">
        <Textarea
          className="min-h-[52px] text-sm font-medium"
          value={scene.text}
          onChange={(e) => updateScene(scene.id, { text: e.target.value, audioUrl: undefined, audioStatus: "idle", audioDuration: undefined })}
          title="장면 대사 (자막·음성)"
        />
        <Textarea
          className="min-h-[64px] text-xs text-muted-foreground"
          placeholder="이미지 프롬프트 (영어 권장)"
          value={scene.imagePrompt}
          onChange={(e) => updateScene(scene.id, { imagePrompt: e.target.value })}
        />
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" className="flex-1" disabled={loading} onClick={() => generateImage(scene, index)}>
            <RefreshCw /> 재생성
          </Button>
          <Button size="sm" variant="outline" className="flex-1" disabled={loading} onClick={() => fileRef.current?.click()}>
            <Upload /> 업로드
          </Button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
        </div>
      </div>
    </Card>
  );
}
