"use client";
import type { CSSProperties } from "react";
import { splitHighlights } from "@/lib/subtitles";
import type { SubtitleStyle } from "@/lib/types";

function hexToRgba(hex: string, a: number) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** FFmpeg(ASS) 렌더링 결과와 최대한 비슷하게 보이도록 만든 자막 렌더러. scale = 화면 너비 / 1080 */
export function SubtitleText({
  style, lines, keywords, scale, animKey,
}: { style: SubtitleStyle; lines: string[]; keywords: string[]; scale: number; animKey?: string | number }) {
  const stroke = style.bgEnabled ? 0 : style.outlineWidth * 2 * scale;
  const textStyle: CSSProperties = {
    fontFamily: `"${style.font}", sans-serif`,
    fontSize: style.fontSize * scale,
    lineHeight: 1.25,
    color: style.textColor,
    WebkitTextStroke: stroke ? `${stroke}px ${style.outlineColor}` : undefined,
    paintOrder: "stroke fill",
    textShadow: style.bgEnabled ? undefined : `0 ${2 * scale}px ${4 * scale}px rgba(0,0,0,.5)`,
    whiteSpace: "nowrap",
  };
  const boxStyle: CSSProperties = style.bgEnabled
    ? { background: hexToRgba(style.bgColor, style.bgOpacity), padding: `${8 * scale}px ${18 * scale}px`, borderRadius: 4 * scale }
    : {};
  return (
    <div key={animKey} className={style.animation !== "none" ? `anim-${style.animation}` : ""} style={{ textAlign: "center" }}>
      <div style={{ display: "inline-block", ...boxStyle }}>
        {lines.map((line, i) => (
          <div key={i} style={textStyle}>
            {splitHighlights(line, keywords).map((p, j) => (
              <span key={j} style={p.hi ? { color: style.highlightColor } : undefined}>
                {p.text}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
