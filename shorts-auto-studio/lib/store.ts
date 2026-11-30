"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SUBTITLE_PRESETS, IMAGE_STYLE_PRESETS } from "./presets";
import type {
  ProjectState, RenderOptions, Scene, Story, SubtitleStyle, TabId, VoiceSettings,
} from "./types";

export interface ApiKeys {
  openai: string;
  elevenlabs: string;
  fal: string;
}

interface Store extends ProjectState {
  tab: TabId;
  keys: ApiKeys;
  imageProvider: "openai" | "flux";
  renderOptions: RenderOptions;
  renderUrl?: string;
  previewSceneIndex: number;
  setTab: (t: TabId) => void;
  setKeys: (k: Partial<ApiKeys>) => void;
  set: (p: Partial<Store>) => void;
  setStories: (s: Story[]) => void;
  selectStory: (s: Story) => void;
  setScript: (s: string) => void;
  setScenes: (s: Scene[]) => void;
  updateScene: (id: string, p: Partial<Scene>) => void;
  setVoice: (p: Partial<VoiceSettings>) => void;
  setSubtitle: (p: Partial<SubtitleStyle>) => void;
  newProject: () => void;
}

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const initialProject = (): ProjectState & { renderUrl?: string; previewSceneIndex: number } => ({
  projectId: newId(),
  title: "",
  stories: [],
  selectedStory: undefined,
  script: "",
  scenes: [],
  voice: { provider: "openai", voiceId: "onyx", speed: 1.15 },
  subtitle: { ...SUBTITLE_PRESETS[0].style },
  imageStyle: { stylePrompt: IMAGE_STYLE_PRESETS[0].prompt },
  renderUrl: undefined,
  previewSceneIndex: 0,
});

export const useStudio = create<Store>()(
  persist(
    (set) => ({
      ...initialProject(),
      tab: "story",
      keys: { openai: "", elevenlabs: "", fal: "" },
      imageProvider: "openai",
      renderOptions: { kenBurns: true, bgmVolume: 0, titleOverlay: true },
      setTab: (tab) => set({ tab }),
      setKeys: (k) => set((s) => ({ keys: { ...s.keys, ...k } })),
      set: (p) => set(p),
      setStories: (stories) => set({ stories }),
      selectStory: (story) => set({ selectedStory: story, title: story.title }),
      setScript: (script) => set({ script }),
      setScenes: (scenes) => set({ scenes, previewSceneIndex: 0, renderUrl: undefined }),
      updateScene: (id, p) =>
        set((s) => ({ scenes: s.scenes.map((sc) => (sc.id === id ? { ...sc, ...p } : sc)), renderUrl: undefined })),
      setVoice: (p) => set((s) => ({ voice: { ...s.voice, ...p } })),
      setSubtitle: (p) => set((s) => ({ subtitle: { ...s.subtitle, ...p }, renderUrl: undefined })),
      newProject: () => set({ ...initialProject(), tab: "story" }),
    }),
    {
      name: "shorts-auto-studio",
      version: 1,
      // 진행 중 상태(loading)는 새로고침 시 초기화
      partialize: (s) => ({
        ...s,
        scenes: s.scenes.map((sc) => ({
          ...sc,
          imageStatus: sc.imageStatus === "loading" ? (sc.imageUrl ? "done" : "idle") : sc.imageStatus,
          audioStatus: sc.audioStatus === "loading" ? (sc.audioUrl ? "done" : "idle") : sc.audioStatus,
        })),
      }),
    },
  ),
);

export function makeScene(p: { text: string; imagePrompt?: string; keywords?: string[] }): Scene {
  return {
    id: newId(),
    text: p.text,
    imagePrompt: p.imagePrompt || "",
    keywords: p.keywords || [],
    imageStatus: "idle",
    audioStatus: "idle",
  };
}
