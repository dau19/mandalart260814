import type { SubtitleStyle } from "./types";

export const FONTS: { family: string; label: string; file: string }[] = [
  { family: "Black Han Sans", label: "검은고딕 (강렬)", file: "BlackHanSans-Regular.ttf" },
  { family: "Do Hyeon", label: "도현 (깔끔)", file: "DoHyeon-Regular.ttf" },
  { family: "Jua", label: "주아 (귀여움)", file: "Jua-Regular.ttf" },
  { family: "Gothic A1", label: "고딕 A1 Black (모던)", file: "GothicA1-Black.ttf" },
  { family: "NanumGothic", label: "나눔고딕 ExtraBold", file: "NanumGothic-ExtraBold.ttf" },
];

const base: Omit<SubtitleStyle, "presetId"> = {
  font: "Black Han Sans",
  fontSize: 78,
  textColor: "#FFFFFF",
  outlineColor: "#000000",
  outlineWidth: 6,
  bgEnabled: false,
  bgColor: "#000000",
  bgOpacity: 0.6,
  highlightColor: "#FFE14D",
  animation: "pop",
  position: "center",
  maxCharsPerLine: 12,
};

export const SUBTITLE_PRESETS: { id: string; name: string; description: string; style: SubtitleStyle }[] = [
  {
    id: "viral-yellow",
    name: "바이럴 옐로",
    description: "흰 글씨 + 굵은 검정 테두리, 핵심 단어 노랑",
    style: { ...base, presetId: "viral-yellow" },
  },
  {
    id: "news-box",
    name: "뉴스 박스",
    description: "반투명 검정 박스 배경, 하단 배치",
    style: {
      ...base,
      presetId: "news-box",
      font: "Gothic A1",
      fontSize: 64,
      outlineWidth: 0,
      bgEnabled: true,
      bgOpacity: 0.7,
      highlightColor: "#FF5A5A",
      animation: "fade",
      position: "lower",
      maxCharsPerLine: 14,
    },
  },
  {
    id: "drama-red",
    name: "막장 드라마",
    description: "검은고딕 + 빨강 강조, 튕기는 애니메이션",
    style: {
      ...base,
      presetId: "drama-red",
      fontSize: 84,
      outlineWidth: 8,
      highlightColor: "#FF3B3B",
      animation: "bounce",
    },
  },
  {
    id: "cute-pastel",
    name: "썰 귀염체",
    description: "주아체 + 핑크 테두리, 민트 강조",
    style: {
      ...base,
      presetId: "cute-pastel",
      font: "Jua",
      fontSize: 76,
      textColor: "#FFFFFF",
      outlineColor: "#FF5FA2",
      outlineWidth: 7,
      highlightColor: "#7CFFCB",
      animation: "slide-up",
    },
  },
  {
    id: "minimal",
    name: "미니멀",
    description: "도현체, 얇은 테두리, 효과 없음",
    style: {
      ...base,
      presetId: "minimal",
      font: "Do Hyeon",
      fontSize: 70,
      outlineWidth: 3,
      highlightColor: "#6EC1FF",
      animation: "none",
      position: "lower",
    },
  },
];

export const OPENAI_VOICES = [
  { id: "onyx", label: "Onyx (남성, 낮고 묵직)" },
  { id: "echo", label: "Echo (남성, 차분)" },
  { id: "alloy", label: "Alloy (중성)" },
  { id: "nova", label: "Nova (여성, 밝음)" },
  { id: "shimmer", label: "Shimmer (여성, 부드러움)" },
  { id: "fable", label: "Fable (내레이터)" },
];

// ElevenLabs 기본 제공 보이스 (multilingual v2로 한국어 가능). 설정 화면에서 내 보이스 불러오기 가능.
export const ELEVENLABS_DEFAULT_VOICES = [
  { id: "pNInz6obpgDQGcFmaJgB", label: "Adam (남성)" },
  { id: "21m00Tcm4TlvDq8ikWAM", label: "Rachel (여성)" },
  { id: "EXAVITQu4vr4xnSDxMaL", label: "Sarah (여성)" },
  { id: "TxGEqnHWrfWFTfGW9XjX", label: "Josh (남성)" },
];

export const IMAGE_STYLE_PRESETS = [
  { id: "webtoon", label: "웹툰풍", prompt: "Korean webtoon style digital illustration, clean line art, vivid colors, dramatic lighting" },
  { id: "realistic", label: "실사풍", prompt: "cinematic photorealistic photo, 35mm, shallow depth of field, moody lighting" },
  { id: "anime", label: "애니풍", prompt: "anime key visual, soft cel shading, expressive characters, detailed background" },
  { id: "3d", label: "3D 캐릭터", prompt: "3D Pixar-like character render, soft global illumination, playful" },
];
