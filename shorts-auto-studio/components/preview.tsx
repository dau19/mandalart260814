"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, SkipBack, Smartphone, Heart, MessageCircle, Share2, Film } from "lucide-react";
import { useStudio } from "@/lib/store";
import { buildCues, sceneTimeline, SUB_Y, wrapLines } from "@/lib/subtitles";
import { SubtitleText } from "./subtitle-text";
import { fmtSec, cn } from "@/lib/utils";

const W = 300;
const H = (W * 16) / 9;
const SCALE = W / 1080;

export function Preview() {
  const { scenes, subtitle, script, selectedStory, title, tab, renderUrl, previewSceneIndex, set, renderOptions } = useStudio();
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [guides, setGuides] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const raf = useRef<number>();
  const origin = useRef(0);
  const currentAudioScene = useRef(-1);

  const timeline = useMemo(() => sceneTimeline(scenes), [scenes]);
  const cues = useMemo(() => buildCues(scenes, subtitle), [scenes, subtitle]);
  const total = timeline.at(-1)?.end ?? 0;
  const sceneIdx = Math.max(0, timeline.findIndex((x) => t >= x.start && t < x.end));
  const cueIdx = cues.findIndex((c) => t >= c.start && t < c.end);
  const cue = cueIdx >= 0 ? cues[cueIdx] : undefined;
  const showVideo = tab === "export" && !!renderUrl;

  const stop = useCallback(() => {
    setPlaying(false);
    if (raf.current) cancelAnimationFrame(raf.current);
    audioRef.current?.pause();
    currentAudioScene.current = -1;
  }, []);

  // 장면 카드 클릭 시 해당 장면으로 이동
  useEffect(() => {
    if (!playing && timeline[previewSceneIndex]) setT(timeline[previewSceneIndex].start + 0.05);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewSceneIndex, scenes.length]);

  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (t > total) setT(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const play = () => {
    if (!scenes.length) return;
    const start = t >= total - 0.05 ? 0 : t;
    origin.current = performance.now() - start * 1000;
    setPlaying(true);
    const tick = () => {
      const now = (performance.now() - origin.current) / 1000;
      if (now >= total) {
        setT(total - 0.01);
        stop();
        return;
      }
      setT(now);
      // 장면이 바뀌면 해당 장면 음성 재생
      const idx = timeline.findIndex((x) => now >= x.start && now < x.end);
      if (idx !== currentAudioScene.current) {
        currentAudioScene.current = idx;
        audioRef.current?.pause();
        const url = scenes[idx]?.audioUrl;
        if (url) {
          const a = audioRef.current ?? new Audio();
          audioRef.current = a;
          a.src = url;
          a.currentTime = Math.max(0, now - timeline[idx].start);
          a.play().catch(() => {});
        }
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const scene = scenes[sceneIdx];
  const subY = SUB_Y[subtitle.position] * SCALE;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Smartphone className="h-4 w-4 text-primary" /> 미리보기 <span className="text-xs font-normal text-muted-foreground">9:16</span>
        </div>
        <button onClick={() => setGuides(!guides)} className={cn("rounded-md border px-2 py-0.5 text-[11px]", guides ? "border-primary text-foreground" : "text-muted-foreground")}>
          쇼츠 UI 가이드
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-5 scrollbar-thin">
        {/* 휴대폰 프레임 */}
        <div className="rounded-[34px] border-[6px] border-zinc-800 bg-black p-0 shadow-2xl ring-1 ring-zinc-700">
          <div className="relative overflow-hidden rounded-[28px] bg-black" style={{ width: W, height: H }}>
            {showVideo ? (
              <video key={renderUrl} src={renderUrl} controls playsInline className="h-full w-full object-cover" />
            ) : scenes.length > 0 ? (
              <>
                {scene?.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${sceneIdx}-${scene.imageUrl}-${playing}`}
                    src={scene.imageUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    style={
                      renderOptions.kenBurns && playing
                        ? {
                            animation: `${sceneIdx % 2 === 0 ? "kb-in" : "kb-out"} ${timeline[sceneIdx].duration}s linear both`,
                            animationDelay: `-${Math.max(0, t - timeline[sceneIdx].start)}s`,
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 text-xs text-zinc-500">
                    {scene?.imageStatus === "loading" ? "이미지 생성 중..." : "이미지 없음"}
                  </div>
                )}
                {renderOptions.titleOverlay && title && <TitleOverlay title={title} />}
                {cue && (
                  <div className="absolute inset-x-0 flex justify-center" style={{ top: subY, transform: "translateY(-50%)" }}>
                    <SubtitleText style={subtitle} lines={cue.lines} keywords={cue.keywords} scale={SCALE} animKey={`${cueIdx}-${playing}`} />
                  </div>
                )}
              </>
            ) : script.trim() ? (
              <div className="absolute inset-0 bg-gradient-to-b from-zinc-800 to-zinc-950">
                {renderOptions.titleOverlay && title && <TitleOverlay title={title} />}
                <div className="absolute inset-x-0 bottom-0 top-24 overflow-y-auto px-5 py-4 text-[13px] leading-6 text-zinc-200 scrollbar-thin">
                  {script.split("\n").filter(Boolean).map((l, i) => (
                    <p key={i} className={i === 0 ? "mb-1 font-bold text-amber-300" : ""}>{l}</p>
                  ))}
                </div>
              </div>
            ) : selectedStory ? (
              <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-b from-rose-900/60 to-zinc-950 p-6">
                <div className="absolute inset-x-0" style={{ top: subY, transform: "translateY(-50%)" }}>
                  <SubtitleText style={subtitle} lines={wrapLines(selectedStory.hook, subtitle.maxCharsPerLine).slice(0, 3)} keywords={[]} scale={SCALE} />
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-zinc-900 to-black text-center text-xs text-zinc-500">
                <Film className="h-8 w-8 text-zinc-700" />
                제작 과정의 결과물이
                <br />
                여기에 실시간으로 표시됩니다
              </div>
            )}

            {guides && !showVideo && (
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute bottom-[120px] right-2 flex flex-col items-center gap-4 text-white/70">
                  <Heart className="h-6 w-6" /> <MessageCircle className="h-6 w-6" /> <Share2 className="h-6 w-6" />
                </div>
                <div className="absolute inset-x-0 bottom-0 h-[110px] bg-gradient-to-t from-black/70 to-transparent p-3 text-[10px] text-white/70">
                  <div className="mt-10 font-bold">@my_channel</div>
                  <div>제목과 설명이 표시되는 영역</div>
                </div>
                <div className="absolute inset-x-0 bottom-[110px] border-t border-dashed border-red-400/70" />
                <div className="absolute bottom-0 right-[56px] top-0 border-l border-dashed border-red-400/70" />
              </div>
            )}
          </div>
        </div>

        {/* 재생 컨트롤 */}
        {scenes.length > 0 && !showVideo && (
          <div className="w-full max-w-[300px] space-y-2">
            <input
              type="range"
              min={0}
              max={total || 1}
              step={0.01}
              value={Math.min(t, total)}
              onChange={(e) => {
                stop();
                setT(parseFloat(e.target.value));
              }}
              className="w-full accent-[hsl(var(--primary))]"
            />
            <div className="flex items-center justify-between">
              <span className="w-20 text-xs tabular-nums text-muted-foreground">
                {fmtSec(t)} / {fmtSec(total)}
              </span>
              <div className="flex gap-1">
                <button className="rounded-full p-2 hover:bg-accent" onClick={() => { stop(); setT(0); set({ previewSceneIndex: 0 }); }}>
                  <SkipBack className="h-4 w-4" />
                </button>
                <button className="rounded-full bg-primary p-2 text-white" onClick={() => (playing ? stop() : play())}>
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
              </div>
              <span className="w-20 text-right text-xs text-muted-foreground">
                장면 {sceneIdx + 1}/{scenes.length}
              </span>
            </div>
            {/* 장면 타임라인 */}
            <div className="flex h-8 gap-0.5 overflow-hidden rounded-md">
              {scenes.map((s, i) => (
                <button
                  key={s.id}
                  title={s.text}
                  onClick={() => { stop(); set({ previewSceneIndex: i }); setT(timeline[i].start + 0.05); }}
                  className={cn("relative h-full overflow-hidden bg-zinc-800", i === sceneIdx && "ring-2 ring-inset ring-primary")}
                  style={{ flexGrow: timeline[i].duration, flexBasis: 0 }}
                >
                  {s.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.imageUrl} alt="" className="h-full w-full object-cover opacity-70" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
        {showVideo && <div className="text-xs text-emerald-400">렌더링된 최종 MP4</div>}
      </div>
    </div>
  );
}

function TitleOverlay({ title }: { title: string }) {
  const lines = wrapLines(title, 14).slice(0, 2);
  return (
    <div className="absolute inset-x-0 text-center" style={{ top: 170 * SCALE }}>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            fontFamily: '"Black Han Sans", sans-serif',
            fontSize: 82 * SCALE,
            lineHeight: 1.2,
            color: "#fff",
            WebkitTextStroke: `${14 * SCALE}px #000`,
            paintOrder: "stroke fill",
          }}
        >
          {l}
        </div>
      ))}
    </div>
  );
}
