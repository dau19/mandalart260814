"use client";
import { useState } from "react";
import { Search, Loader2, Flame, PenLine, ChevronDown, Plus } from "lucide-react";
import { useStudio } from "@/lib/store";
import { findStories, useUi, writeScript } from "@/lib/actions";
import { Button } from "../ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { TabHeader } from "../tab-header";
import { DemoBanner } from "../demo-banner";
import { cn } from "@/lib/utils";

const CATEGORIES = ["전체", "연애/결혼", "직장", "가족", "학교", "이웃", "반전/소름", "사이다"];

export function StoryTab() {
  const { stories, selectedStory, selectStory, setTab, setScript, script } = useStudio();
  const busy = useUi((s) => s.busy);
  const [category, setCategory] = useState("전체");
  const [topic, setTopic] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const onPick = (id: string) => {
    const story = stories.find((s) => s.id === id)!;
    if (script.trim() && selectedStory?.id !== story.id && !confirm("기존 대본을 새 사연의 대본으로 바꿀까요?")) return;
    selectStory(story);
    setScript("");
    setTab("script");
    writeScript(story);
  };

  return (
    <div>
      <TabHeader step={1} title="사연 찾기" description="AI가 커뮤니티에서 화제가 될 만한 사연 주제와 아웃라인을 찾아 드립니다.">
        <Button size="lg" onClick={() => findStories({ category, topic })} disabled={busy.stories}>
          {busy.stories ? <Loader2 className="animate-spin" /> : <Search />} 사연 찾기
        </Button>
      </TabHeader>
      <DemoBanner />

      <Card className="mb-6">
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs transition-colors",
                  category === c ? "border-primary bg-primary/15 text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <Input
            placeholder="참고 키워드 (선택) 예: 시어머니, 축의금, 퇴사, 중고거래"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && findStories({ category, topic })}
          />
        </CardContent>
      </Card>

      {stories.length === 0 && !busy.stories && (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          <Flame className="mx-auto mb-3 h-8 w-8 text-primary/60" />
          &quot;사연 찾기&quot; 버튼을 눌러 바이럴 사연 후보를 받아보세요.
        </div>
      )}
      {busy.stories && stories.length === 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {stories.map((s) => {
          const selected = selectedStory?.id === s.id;
          return (
            <Card key={s.id} className={cn("flex flex-col transition-colors", selected && "border-primary ring-1 ring-primary")}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{s.category}</Badge>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                    <Flame className="h-3.5 w-3.5" /> {s.viralScore}
                  </div>
                </div>
                <CardTitle className="text-base">{s.title}</CardTitle>
                <div className="h-1 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-gradient-to-r from-amber-400 to-primary" style={{ width: `${s.viralScore}%` }} />
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-2 text-sm">
                <p className="rounded-md bg-primary/10 px-3 py-2 font-medium">“{s.hook}”</p>
                <p className="text-muted-foreground">{s.summary}</p>
                <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setOpen(open === s.id ? null : s.id)}>
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open === s.id && "rotate-180")} /> 아웃라인
                </button>
                {open === s.id && (
                  <ol className="space-y-1 pl-1 text-xs text-muted-foreground">
                    {s.outline.map((o, i) => (
                      <li key={i}>
                        <span className="mr-1 font-bold text-foreground">{["기", "승", "전", "결"][i] ?? i + 1}</span> {o}
                      </li>
                    ))}
                  </ol>
                )}
                <div className="flex flex-wrap gap-1">
                  {s.tags.map((t) => (
                    <span key={t} className="text-xs text-sky-400">#{t}</span>
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" variant={selected ? "secondary" : "default"} onClick={() => onPick(s.id)}>
                  <PenLine /> 이 사연으로 대본 쓰기
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      {stories.length > 0 && (
        <div className="mt-6 text-center">
          <Button variant="outline" onClick={() => findStories({ category, topic, append: true })} disabled={busy.stories}>
            {busy.stories ? <Loader2 className="animate-spin" /> : <Plus />} 사연 더 찾기
          </Button>
        </div>
      )}
    </div>
  );
}
