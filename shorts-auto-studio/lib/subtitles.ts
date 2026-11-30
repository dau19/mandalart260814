import type { Scene, SubtitleStyle } from "./types";

/** 자막 한 덩어리 (화면에 한 번에 보이는 1~2줄) */
export interface Cue {
  sceneIndex: number;
  start: number;
  end: number;
  lines: string[];
  keywords: string[];
}

export const FPS = 30;
export const DEFAULT_SCENE_SECONDS = 3;

/** 장면 길이: 오디오가 있으면 오디오 길이, 없으면 글자수 기반 추정. 프레임 단위로 반올림. */
export function sceneDuration(scene: Scene): number {
  const raw = scene.audioDuration && scene.audioDuration > 0
    ? scene.audioDuration + 0.15
    : Math.max(1.5, scene.text.replace(/\s/g, "").length * 0.2);
  return Math.round(raw * FPS) / FPS;
}

export function sceneTimeline(scenes: Scene[]) {
  let t = 0;
  return scenes.map((s) => {
    const d = sceneDuration(s);
    const item = { start: t, end: t + d, duration: d };
    t += d;
    return item;
  });
}

/** 어절 단위로 줄바꿈 (한 줄 최대 글자 수 기준) */
export function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** 장면 문장을 화면용 자막 덩어리(최대 2줄)로 나누고, 글자 수 비율로 시간을 배분 */
export function buildCues(scenes: Scene[], style: SubtitleStyle): Cue[] {
  const timeline = sceneTimeline(scenes);
  const cues: Cue[] = [];
  scenes.forEach((scene, i) => {
    const { start, duration } = timeline[i];
    const lines = wrapLines(scene.text, style.maxCharsPerLine);
    const chunks: string[][] = [];
    for (let k = 0; k < lines.length; k += 2) chunks.push(lines.slice(k, k + 2));
    if (chunks.length === 0) return;
    const total = chunks.reduce((n, c) => n + c.join("").length, 0) || 1;
    let t = start;
    chunks.forEach((c, ci) => {
      const len = (c.join("").length / total) * duration;
      const end = ci === chunks.length - 1 ? start + duration : t + len;
      cues.push({ sceneIndex: i, start: t, end, lines: c, keywords: scene.keywords || [] });
      t = end;
    });
  });
  return cues;
}

/** 텍스트를 강조 단어 기준으로 분리 → [{text, hi}] */
export function splitHighlights(line: string, keywords: string[]): { text: string; hi: boolean }[] {
  const kws = keywords.filter((k) => k && k.trim().length > 0).sort((a, b) => b.length - a.length);
  if (kws.length === 0) return [{ text: line, hi: false }];
  const escaped = kws.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "g");
  return line
    .split(re)
    .filter((p) => p.length > 0)
    .map((p) => ({ text: p, hi: kws.includes(p) }));
}

// ───────────────────────── SRT ─────────────────────────
function srtTime(t: number) {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
}

export function buildSrt(cues: Cue[]): string {
  return cues
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.lines.join("\n")}\n`)
    .join("\n");
}

// ───────────────────────── ASS (FFmpeg 렌더링용) ─────────────────────────
function assTime(t: number) {
  const cs = Math.max(0, Math.round(t * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const r = cs % 100;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${h}:${p(m)}:${p(s)}.${p(r)}`;
}

/** #RRGGBB + 투명도(0~1, 1=불투명) → &HAABBGGRR */
export function assColor(hex: string, opacity = 1) {
  const h = hex.replace("#", "").padEnd(6, "0");
  const r = h.slice(0, 2), g = h.slice(2, 4), b = h.slice(4, 6);
  const a = Math.round((1 - opacity) * 255).toString(16).padStart(2, "0");
  return `&H${a}${b}${g}${r}`.toUpperCase();
}

export const SUB_Y: Record<SubtitleStyle["position"], number> = { upper: 520, center: 1000, lower: 1420 };

function animTags(style: SubtitleStyle, x: number, y: number) {
  switch (style.animation) {
    case "pop":
      return `\\pos(${x},${y})\\fscx70\\fscy70\\t(0,120,\\fscx108\\fscy108)\\t(120,200,\\fscx100\\fscy100)`;
    case "bounce":
      return `\\pos(${x},${y})\\fscx125\\fscy125\\t(0,90,\\fscx90\\fscy90)\\t(90,160,\\fscx106\\fscy106)\\t(160,230,\\fscx100\\fscy100)`;
    case "fade":
      return `\\pos(${x},${y})\\fad(180,120)`;
    case "slide-up":
      return `\\move(${x},${y + 70},${x},${y},0,200)\\fad(150,0)`;
    default:
      return `\\pos(${x},${y})`;
  }
}

function escAss(s: string) {
  return s.replace(/\\/g, "＼").replace(/[{}]/g, "");
}

export function buildAss(cues: Cue[], style: SubtitleStyle, opts: { title?: string; totalDuration?: number } = {}) {
  const primary = assColor(style.textColor);
  const hi = assColor(style.highlightColor);
  const box = style.bgEnabled;
  const outlineColor = box ? assColor(style.bgColor, style.bgOpacity) : assColor(style.outlineColor);
  const borderStyle = box ? 3 : 1;
  const outline = box ? 18 : style.outlineWidth;
  const shadow = box ? 0 : 2;

  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,${style.font},${style.fontSize},${primary},${primary},${outlineColor},&H80000000,0,0,0,0,100,100,0,0,${borderStyle},${outline},${shadow},5,60,60,0,1
Style: Title,Black Han Sans,82,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,7,0,8,60,60,170,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const events: string[] = [];
  if (opts.title && opts.totalDuration) {
    const t = wrapLines(opts.title, 14).slice(0, 2).map(escAss).join("\\N");
    events.push(`Dialogue: 1,${assTime(0)},${assTime(opts.totalDuration)},Title,,0,0,0,,${t}`);
  }
  const y = SUB_Y[style.position];
  for (const c of cues) {
    const text = c.lines
      .map((line) =>
        splitHighlights(line, c.keywords)
          .map((p) => (p.hi ? `{\\c${hi}}${escAss(p.text)}{\\c${primary}}` : escAss(p.text)))
          .join(""),
      )
      .join("\\N");
    events.push(
      `Dialogue: 0,${assTime(c.start)},${assTime(c.end)},Sub,,0,0,0,,{${animTags(style, 540, y)}}${text}`,
    );
  }
  return header + events.join("\n") + "\n";
}
