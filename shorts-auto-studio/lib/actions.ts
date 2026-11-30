"use client";
import { create } from "zustand";
import { api, apiBlob, downloadBlob, pool } from "./api";
import { makeScene, useStudio } from "./store";
import type { Scene, Story } from "./types";

/** 진행 중 작업 표시용 (저장하지 않음) */
interface UiState {
  busy: Record<string, boolean>;
  demo: boolean;
  toast?: { type: "error" | "info"; message: string };
  setBusy: (k: string, v: boolean) => void;
  notify: (type: "error" | "info", message: string) => void;
}
export const useUi = create<UiState>((set) => ({
  busy: {},
  demo: false,
  setBusy: (k, v) => set((s) => ({ busy: { ...s.busy, [k]: v } })),
  notify: (type, message) => {
    set({ toast: { type, message } });
    setTimeout(() => set((s) => (s.toast?.message === message ? { toast: undefined } : {})), 5000);
  },
}));

const ui = () => useUi.getState();
const st = () => useStudio.getState();

async function withBusy<T>(key: string, fn: () => Promise<T>): Promise<T | undefined> {
  ui().setBusy(key, true);
  try {
    return await fn();
  } catch (e) {
    ui().notify("error", e instanceof Error ? e.message : String(e));
    return undefined;
  } finally {
    ui().setBusy(key, false);
  }
}

function markDemo(r: { demo?: boolean }) {
  if (r.demo !== undefined) useUi.setState({ demo: !!r.demo });
}

// ───────── 1. 사연 찾기 ─────────
export function findStories(opts: { topic?: string; category?: string; count?: number; append?: boolean }) {
  return withBusy("stories", async () => {
    const exclude = opts.append ? st().stories.map((s) => s.title) : [];
    const r = await api<{ demo: boolean; stories: Story[] }>("/api/stories", { ...opts, exclude });
    markDemo(r);
    st().setStories(opts.append ? [...st().stories, ...r.stories] : r.stories);
  });
}

// ───────── 2. 대본 ─────────
export function writeScript(story: Story, opts: { tone?: string; length?: number } = {}) {
  return withBusy("script", async () => {
    const r = await api<{ demo: boolean; script: string }>("/api/script", { story, ...opts });
    markDemo(r);
    st().setScript(r.script);
  });
}

export function splitScenes() {
  return withBusy("scenes", async () => {
    const { script, imageStyle } = st();
    const r = await api<{ demo: boolean; scenes: { text: string; imagePrompt: string; keywords: string[] }[] }>(
      "/api/scenes",
      { script, stylePrompt: imageStyle.stylePrompt },
    );
    markDemo(r);
    st().setScenes(r.scenes.map(makeScene));
    return true;
  });
}

// ───────── 3. 이미지 ─────────
export async function generateImage(scene: Scene, index: number) {
  const { projectId, imageStyle, imageProvider, updateScene } = st();
  updateScene(scene.id, { imageStatus: "loading", imageError: undefined });
  try {
    const r = await api<{ demo: boolean; url: string }>("/api/image", {
      projectId,
      prompt: scene.imagePrompt || scene.text,
      stylePrompt: imageStyle.stylePrompt,
      seed: index,
      provider: imageProvider,
    });
    markDemo(r);
    updateScene(scene.id, { imageUrl: r.url, imageStatus: "done" });
  } catch (e) {
    updateScene(scene.id, { imageStatus: "error", imageError: e instanceof Error ? e.message : String(e) });
  }
}

export function generateAllImages(onlyMissing = true) {
  return withBusy("images", async () => {
    const scenes = st().scenes.map((s, i) => ({ s, i })).filter(({ s }) => !onlyMissing || !s.imageUrl);
    await pool(scenes, 3, ({ s, i }) => generateImage(s, i));
  });
}

// ───────── 4. 음성 ─────────
export async function generateVoice(scene: Scene) {
  const { projectId, voice, updateScene } = st();
  updateScene(scene.id, { audioStatus: "loading", audioError: undefined });
  try {
    const r = await api<{ demo: boolean; url: string; duration: number }>("/api/tts", { projectId, text: scene.text, voice });
    markDemo(r);
    updateScene(scene.id, { audioUrl: r.url, audioDuration: r.duration, audioStatus: "done" });
  } catch (e) {
    updateScene(scene.id, { audioStatus: "error", audioError: e instanceof Error ? e.message : String(e) });
  }
}

export function generateAllVoices(onlyMissing = false) {
  return withBusy("voices", async () => {
    const scenes = st().scenes.filter((s) => !onlyMissing || !s.audioUrl);
    await pool(scenes, 4, (s) => generateVoice(s));
  });
}

// ───────── 6. 내보내기 ─────────
interface Job { status: string; progress: number; step: string; url?: string; error?: string }

export function renderVideo(onProgress: (j: Job) => void) {
  return withBusy("render", async () => {
    const { projectId, title, scenes, subtitle, renderOptions } = st();
    const { jobId } = await api<{ jobId: string }>("/api/render", { projectId, title, scenes, subtitle, options: renderOptions });
    for (;;) {
      await new Promise((r) => setTimeout(r, 1000));
      const j = await api<Job>(`/api/render?id=${jobId}`, undefined, "GET");
      onProgress(j);
      if (j.status === "done") {
        st().set({ renderUrl: j.url });
        return j;
      }
      if (j.status === "error") throw new Error(j.error || "렌더링 실패");
    }
  });
}

export function exportPackage() {
  return withBusy("package", async () => {
    const { projectId, title, scenes, subtitle, renderOptions, script } = st();
    const blob = await apiBlob("/api/package", { projectId, title, scenes, subtitle, options: renderOptions, script });
    downloadBlob(blob, `shorts-assets-${new Date().toISOString().slice(0, 10)}.zip`);
  });
}
