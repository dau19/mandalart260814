"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Play, Pause, RefreshCw, AlertTriangle, ArrowRight, Clock } from "lucide-react";
import { useStudio } from "@/lib/store";
import { generateAllVoices, generateVoice, useUi } from "@/lib/actions";
import { apiGet } from "@/lib/api";
import { ELEVENLABS_DEFAULT_VOICES, OPENAI_VOICES } from "@/lib/presets";
import { sceneTimeline } from "@/lib/subtitles";
import type { Scene, TTSProvider } from "@/lib/types";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Label, NativeSelect } from "../ui/input";
import { Slider } from "../ui/slider";
import { TabHeader } from "../tab-header";
import { DemoBanner } from "../demo-banner";
import { fmtSec } from "@/lib/utils";

export function VoiceTab() {
  const { scenes, voice, setVoice, setTab, keys } = useStudio();
  const busy = useUi((s) => s.busy);
  const [elVoices, setElVoices] = useState(ELEVENLABS_DEFAULT_VOICES);
  const [playing, setPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (voice.provider !== "elevenlabs") return;
    apiGet<{ voices: { id: string; label: string }[] }>("/api/voices")
      .then((r) => r.voices.length && setElVoices(r.voices))
      .catch(() => {});
  }, [voice.provider, keys.elevenlabs]);

  const voices = voice.provider === "openai" ? OPENAI_VOICES : elVoices;
  const done = scenes.filter((s) => s.audioUrl).length;
  const timeline = sceneTimeline(scenes);
  const total = timeline.at(-1)?.end ?? 0;

  const play = (s: Scene) => {
    audioRef.current?.pause();
    if (playing === s.id || !s.audioUrl) {
      setPlaying(null);
      return;
    }
    const a = new Audio(s.audioUrl);
    a.onended = () => setPlaying(null);
    a.play();
    audioRef.current = a;
    setPlaying(s.id);
  };

  const changeProvider = (p: TTSProvider) => {
    setVoice({ provider: p, voiceId: p === "openai" ? OPENAI_VOICES[0].id : elVoices[0].id });
  };

  return (
    <div>
      <TabHeader step={4} title="음성 (TTS)" description="장면별 대사를 AI 성우 음성으로 변환합니다. 음성 길이에 맞춰 장면 길이가 자동으로 정해져요.">
        <Button variant="outline" onClick={() => generateAllVoices(false)} disabled={!scenes.length || busy.voices}>
          <RefreshCw /> 전체 다시 생성
        </Button>
        <Button onClick={() => (done < scenes.length ? generateAllVoices(true) : setTab("subtitle"))} disabled={!scenes.length || busy.voices}>
          {busy.voices ? <Loader2 className="animate-spin" /> : done < scenes.length ? <Mic /> : <ArrowRight />}
          {done < scenes.length ? `음성 생성 (${done}/${scenes.length})` : "다음: 자막 꾸미기"}
        </Button>
      </TabHeader>
      <DemoBanner />

      <Card className="mb-5">
        <CardContent className="grid gap-5 pt-5 md:grid-cols-3">
          <div className="space-y-1">
            <Label>TTS 엔진</Label>
            <NativeSelect value={voice.provider} onChange={(e) => changeProvider(e.target.value as TTSProvider)}>
              <option value="openai">OpenAI TTS</option>
              <option value="elevenlabs">ElevenLabs (multilingual v2)</option>
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label>성우 목소리</Label>
            <NativeSelect value={voice.voiceId} onChange={(e) => setVoice({ voiceId: e.target.value })}>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>{v.label}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label>배속: {voice.speed.toFixed(2)}x</Label>
            <div className="flex h-9 items-center gap-3">
              <span className="text-[11px] text-muted-foreground">1.0x</span>
              <Slider min={1} max={1.35} step={0.05} value={[voice.speed]} onValueChange={([v]) => setVoice({ speed: Math.round(v * 100) / 100 })} />
              <span className="text-[11px] text-muted-foreground">1.35x</span>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground md:col-span-3">
            목소리·배속을 바꾼 뒤에는 &quot;전체 다시 생성&quot;을 눌러야 반영됩니다. 쇼츠는 보통 1.1~1.2x가 몰입감이 좋아요.
          </p>
        </CardContent>
      </Card>

      {scenes.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">먼저 대본을 장면으로 분할해 주세요.</div>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>장면 {scenes.length}개 · 음성 {done}개 완료</span>
            <span className={`flex items-center gap-1 ${total > 60 ? "text-amber-400" : ""}`}>
              <Clock className="h-3.5 w-3.5" /> 총 길이 {fmtSec(total)} {total > 60 && "(60초 초과)"}
            </span>
          </div>
          <div className="divide-y rounded-xl border bg-card">
            {scenes.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-7 text-xs font-bold text-muted-foreground">#{i + 1}</span>
                <Button size="icon" variant={playing === s.id ? "default" : "secondary"} className="h-8 w-8 shrink-0" disabled={!s.audioUrl} onClick={() => play(s)}>
                  {playing === s.id ? <Pause /> : <Play />}
                </Button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{s.text}</div>
                  {s.audioStatus === "error" && (
                    <div className="flex items-center gap-1 text-xs text-red-400">
                      <AlertTriangle className="h-3 w-3" /> {s.audioError}
                    </div>
                  )}
                </div>
                <span className="w-16 text-right text-xs tabular-nums text-muted-foreground">
                  {s.audioStatus === "loading" ? <Loader2 className="ml-auto h-4 w-4 animate-spin" /> : s.audioDuration ? `${s.audioDuration.toFixed(1)}초` : "-"}
                </span>
                <Button size="sm" variant="ghost" disabled={s.audioStatus === "loading"} onClick={() => generateVoice(s)}>
                  <RefreshCw />
                </Button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
