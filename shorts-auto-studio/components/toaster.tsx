"use client";
import { AlertTriangle, Info } from "lucide-react";
import { useUi } from "@/lib/actions";

export function Toaster() {
  const toast = useUi((s) => s.toast);
  if (!toast) return null;
  return (
    <div className="fixed bottom-5 left-1/2 z-50 flex max-w-xl -translate-x-1/2 items-start gap-2 rounded-lg border bg-card px-4 py-3 text-sm shadow-2xl">
      {toast.type === "error" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />}
      <span className="break-all">{toast.message}</span>
    </div>
  );
}
