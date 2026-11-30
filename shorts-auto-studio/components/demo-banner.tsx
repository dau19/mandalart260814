"use client";
import { FlaskConical } from "lucide-react";
import { useUi } from "@/lib/actions";

export function DemoBanner() {
  const demo = useUi((s) => s.demo);
  if (!demo) return null;
  return (
    <div className="mb-5 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
      <FlaskConical className="h-4 w-4 shrink-0" />
      데모 모드: API 키가 없어 샘플 사연·그라디언트 이미지·무음 오디오로 동작 중입니다. 좌측 하단 &quot;API 키 · 설정&quot;에서 키를 입력하세요.
    </div>
  );
}
