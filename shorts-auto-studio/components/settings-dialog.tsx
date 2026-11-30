"use client";
import { useEffect, useState } from "react";
import { X, CheckCircle2, XCircle, KeyRound } from "lucide-react";
import { useStudio } from "@/lib/store";
import { apiGet } from "@/lib/api";
import { Button } from "./ui/button";
import { Input, Label } from "./ui/input";

interface Status {
  openai: boolean;
  elevenlabs: boolean;
  fal: boolean;
  envOpenai: boolean;
  envElevenlabs: boolean;
  ffmpeg: boolean;
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { keys, setKeys } = useStudio();
  const [draft, setDraft] = useState(keys);
  const [status, setStatus] = useState<Status | null>(null);

  const refresh = () => apiGet<Status>("/api/status").then(setStatus).catch(() => setStatus(null));

  useEffect(() => {
    if (open) {
      setDraft(keys);
      refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const Row = ({ ok, label }: { ok?: boolean; label: string }) => (
    <div className="flex items-center gap-2 text-sm">
      {ok ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
      <span className={ok ? "" : "text-muted-foreground"}>{label}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <KeyRound className="h-5 w-5 text-primary" /> API 키 · 설정
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
          키는 이 브라우저에만 저장되어 요청 시 서버로 전달됩니다. 서버의 <code>.env.local</code> 에
          <code> OPENAI_API_KEY</code>, <code>ELEVENLABS_API_KEY</code> 를 넣어두면 여기를 비워도 됩니다.
          키가 하나도 없으면 <b>데모 모드</b>(샘플 사연·그라디언트 이미지·무음)로 전체 흐름을 체험할 수 있어요.
        </p>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>OpenAI API Key (GPT · DALL-E · TTS)</Label>
            <Input type="password" placeholder={status?.envOpenai ? "서버 환경 변수 사용 중" : "sk-..."} value={draft.openai} onChange={(e) => setDraft({ ...draft, openai: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>ElevenLabs API Key (선택)</Label>
            <Input type="password" placeholder={status?.envElevenlabs ? "서버 환경 변수 사용 중" : "xi-..."} value={draft.elevenlabs} onChange={(e) => setDraft({ ...draft, elevenlabs: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>fal.ai API Key (Flux 이미지, 선택)</Label>
            <Input type="password" value={draft.fal} onChange={(e) => setDraft({ ...draft, fal: e.target.value })} />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-lg border bg-background/50 p-3">
          <Row ok={status?.openai} label="OpenAI 연결" />
          <Row ok={status?.elevenlabs} label="ElevenLabs 연결" />
          <Row ok={status?.fal} label="Flux(fal.ai) 연결" />
          <Row ok={status?.ffmpeg} label="FFmpeg (영상 렌더링)" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            닫기
          </Button>
          <Button
            onClick={() => {
              setKeys(draft);
              setTimeout(refresh, 50);
            }}
          >
            저장
          </Button>
        </div>
      </div>
    </div>
  );
}
