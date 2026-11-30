"use client";
import { useEffect, useState } from "react";
import { Search, FileText, ImageIcon, Mic, Captions, Clapperboard, Settings, Plus, Check, Sparkles } from "lucide-react";
import { useStudio } from "@/lib/store";
import type { TabId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Preview } from "./preview";
import { SettingsDialog } from "./settings-dialog";
import { Toaster } from "./toaster";
import { StoryTab } from "./tabs/story-tab";
import { ScriptTab } from "./tabs/script-tab";
import { ImagesTab } from "./tabs/images-tab";
import { VoiceTab } from "./tabs/voice-tab";
import { SubtitleTab } from "./tabs/subtitle-tab";
import { ExportTab } from "./tabs/export-tab";

const TABS: { id: TabId; label: string; icon: React.ElementType; hint: string }[] = [
  { id: "story", label: "사연 찾기", icon: Search, hint: "바이럴 사연 탐색" },
  { id: "script", label: "대본", icon: FileText, hint: "40~60초 대본" },
  { id: "images", label: "장면 이미지", icon: ImageIcon, hint: "AI 이미지 생성" },
  { id: "voice", label: "음성 (TTS)", icon: Mic, hint: "AI 성우 내레이션" },
  { id: "subtitle", label: "자막 & 효과", icon: Captions, hint: "자막 스타일" },
  { id: "export", label: "내보내기 & 편집", icon: Clapperboard, hint: "MP4 · CapCut" },
];

export default function Studio() {
  const [mounted, setMounted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const s = useStudio();
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-screen bg-background" />;

  const done: Record<TabId, boolean> = {
    story: !!s.selectedStory,
    script: s.script.trim().length > 0,
    images: s.scenes.length > 0 && s.scenes.every((x) => x.imageUrl),
    voice: s.scenes.length > 0 && s.scenes.every((x) => x.audioUrl),
    subtitle: s.scenes.length > 0 && s.scenes.every((x) => x.audioUrl),
    export: !!s.renderUrl,
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* 좌측 사이드바 */}
      <aside className="flex w-60 shrink-0 flex-col border-r bg-card/40">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">Shorts Auto Studio</div>
            <div className="text-[11px] text-muted-foreground">AI 썰 쇼츠 제작</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {TABS.map((t, i) => {
            const active = s.tab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => s.setTab(t.id)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                  active ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                    done[t.id] ? "bg-emerald-500/20 text-emerald-400" : active ? "bg-primary text-white" : "bg-secondary",
                  )}
                >
                  {done[t.id] ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">{t.hint}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="space-y-2 border-t p-3">
          <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setSettingsOpen(true)}>
            <Settings /> API 키 · 설정
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground"
            onClick={() => {
              if (confirm("현재 프로젝트를 비우고 새로 시작할까요?")) s.newProject();
            }}
          >
            <Plus /> 새 프로젝트
          </Button>
        </div>
      </aside>

      {/* 메인 작업 영역 */}
      <main className="min-w-0 flex-1 overflow-y-auto scrollbar-thin">
        <div className="mx-auto max-w-4xl px-8 py-8">
          {s.tab === "story" && <StoryTab />}
          {s.tab === "script" && <ScriptTab />}
          {s.tab === "images" && <ImagesTab />}
          {s.tab === "voice" && <VoiceTab />}
          {s.tab === "subtitle" && <SubtitleTab />}
          {s.tab === "export" && <ExportTab />}
        </div>
      </main>

      {/* 우측 고정 9:16 미리보기 */}
      <aside className="hidden w-[380px] shrink-0 flex-col border-l bg-card/40 lg:flex">
        <Preview />
      </aside>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Toaster />
    </div>
  );
}
