"use client";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useStudio } from "@/lib/store";
import { FONTS, SUBTITLE_PRESETS } from "@/lib/presets";
import type { SubtitleAnimation, SubtitlePosition } from "@/lib/types";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input, Label, NativeSelect } from "../ui/input";
import { Slider } from "../ui/slider";
import { Switch } from "../ui/switch";
import { TabHeader } from "../tab-header";
import { SubtitleText } from "../subtitle-text";
import { cn } from "@/lib/utils";

const ANIMS: { id: SubtitleAnimation; label: string }[] = [
  { id: "none", label: "없음" },
  { id: "pop", label: "팝" },
  { id: "bounce", label: "바운스" },
  { id: "fade", label: "페이드" },
  { id: "slide-up", label: "슬라이드 업" },
];
const POSITIONS: { id: SubtitlePosition; label: string }[] = [
  { id: "upper", label: "상단" },
  { id: "center", label: "중앙" },
  { id: "lower", label: "하단" },
];

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-10 cursor-pointer rounded border bg-transparent" />
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="font-mono text-xs uppercase" />
      </div>
    </div>
  );
}

function Chips<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => onChange(it.id)}
          className={cn(
            "rounded-md border px-3 py-1.5 text-xs transition-colors",
            value === it.id ? "border-primary bg-primary/15" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function SubtitleTab() {
  const { subtitle, setSubtitle, scenes, updateScene, setTab, renderOptions, set } = useStudio();

  return (
    <div>
      <TabHeader step={5} title="자막 & 효과" description="모바일에서 잘 읽히는 9:16 자막 스타일을 고르고 핵심 단어 강조를 설정하세요. 오른쪽 미리보기에 바로 반영됩니다.">
        <Button onClick={() => setTab("export")}>
          <ArrowRight /> 다음: 내보내기
        </Button>
      </TabHeader>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {SUBTITLE_PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => setSubtitle({ ...p.style })}
            className={cn(
              "overflow-hidden rounded-xl border text-left transition-colors",
              subtitle.presetId === p.id ? "border-primary ring-1 ring-primary" : "hover:border-muted-foreground/40",
            )}
          >
            <div className="flex h-20 items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900">
              <SubtitleText style={{ ...p.style, animation: "none" }} lines={["핵심 단어 강조"]} keywords={["핵심"]} scale={0.22} />
            </div>
            <div className="p-2.5">
              <div className="text-xs font-semibold">{p.name}</div>
              <div className="text-[10px] leading-tight text-muted-foreground">{p.description}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">글꼴 · 크기 · 배치</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>폰트</Label>
              <NativeSelect value={subtitle.font} onChange={(e) => setSubtitle({ font: e.target.value, presetId: "custom" })}>
                {FONTS.map((f) => (
                  <option key={f.family} value={f.family} style={{ fontFamily: f.family }}>{f.label}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label>글자 크기: {subtitle.fontSize}px (1080×1920 기준)</Label>
              <Slider min={48} max={110} step={2} value={[subtitle.fontSize]} onValueChange={([v]) => setSubtitle({ fontSize: v, presetId: "custom" })} />
            </div>
            <div className="space-y-2">
              <Label>한 줄 최대 글자 수: {subtitle.maxCharsPerLine}자</Label>
              <Slider min={6} max={18} step={1} value={[subtitle.maxCharsPerLine]} onValueChange={([v]) => setSubtitle({ maxCharsPerLine: v })} />
            </div>
            <div className="space-y-2">
              <Label>자막 위치</Label>
              <Chips items={POSITIONS} value={subtitle.position} onChange={(v) => setSubtitle({ position: v })} />
            </div>
            <div className="space-y-2">
              <Label>텍스트 애니메이션</Label>
              <Chips items={ANIMS} value={subtitle.animation} onChange={(v) => setSubtitle({ animation: v, presetId: "custom" })} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm">상단 제목 고정 표시</div>
                <div className="text-[11px] text-muted-foreground">영상 내내 상단에 제목을 띄웁니다</div>
              </div>
              <Switch checked={renderOptions.titleOverlay} onCheckedChange={(v) => set({ renderOptions: { ...renderOptions, titleOverlay: v } })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">색상 · 테두리 · 배경</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <ColorField label="글자 색" value={subtitle.textColor} onChange={(v) => setSubtitle({ textColor: v, presetId: "custom" })} />
              <ColorField label="핵심 단어 강조 색" value={subtitle.highlightColor} onChange={(v) => setSubtitle({ highlightColor: v, presetId: "custom" })} />
              <ColorField label="테두리 색" value={subtitle.outlineColor} onChange={(v) => setSubtitle({ outlineColor: v, presetId: "custom" })} />
              <div className="space-y-2">
                <Label>테두리 두께: {subtitle.outlineWidth}</Label>
                <div className="flex h-9 items-center">
                  <Slider min={0} max={12} step={1} value={[subtitle.outlineWidth]} onValueChange={([v]) => setSubtitle({ outlineWidth: v, presetId: "custom" })} />
                </div>
              </div>
            </div>
            <div className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">자막 배경 박스</span>
                <Switch checked={subtitle.bgEnabled} onCheckedChange={(v) => setSubtitle({ bgEnabled: v, presetId: "custom" })} />
              </div>
              {subtitle.bgEnabled && (
                <div className="grid grid-cols-2 gap-3">
                  <ColorField label="배경 색" value={subtitle.bgColor} onChange={(v) => setSubtitle({ bgColor: v })} />
                  <div className="space-y-2">
                    <Label>불투명도: {Math.round(subtitle.bgOpacity * 100)}%</Label>
                    <div className="flex h-9 items-center">
                      <Slider min={0.2} max={1} step={0.05} value={[subtitle.bgOpacity]} onValueChange={([v]) => setSubtitle({ bgOpacity: v })} />
                    </div>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-muted-foreground">배경 박스를 켜면 글자 테두리 대신 박스가 적용됩니다.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">장면별 핵심 단어 강조</CardTitle>
          <p className="text-xs text-muted-foreground">쉼표(,)로 구분. 대사에 그대로 들어있는 단어만 강조 색으로 표시됩니다.</p>
        </CardHeader>
        <CardContent>
          {scenes.length === 0 ? (
            <div className="text-sm text-muted-foreground">장면이 없습니다.</div>
          ) : (
            <div className="space-y-2">
              {scenes.map((s, i) => (
                <div key={s.id} className="grid grid-cols-[32px_1fr_220px] items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground">#{i + 1}</span>
                  <span className="truncate text-sm">{s.text}</span>
                  <KeywordInput value={s.keywords} onCommit={(keywords) => updateScene(s.id, { keywords })} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function KeywordInput({ value, onCommit }: { value: string[]; onCommit: (v: string[]) => void }) {
  const [raw, setRaw] = useState(value.join(", "));
  const joined = value.join(", ");
  useEffect(() => {
    setRaw((r) => (r.split(",").map((k) => k.trim()).filter(Boolean).join(", ") === joined ? r : joined));
  }, [joined]);
  const commit = (text: string) => onCommit(text.split(",").map((k) => k.trim()).filter(Boolean));
  return (
    <Input
      className="h-8 text-xs"
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        if (!e.target.value.trim().endsWith(",")) commit(e.target.value);
      }}
      onBlur={() => commit(raw)}
    />
  );
}
