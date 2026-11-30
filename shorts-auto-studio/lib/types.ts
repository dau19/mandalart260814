export type TabId = "story" | "script" | "images" | "voice" | "subtitle" | "export";

export interface Story {
  id: string;
  title: string;
  category: string;
  hook: string;
  summary: string;
  outline: string[];
  viralScore: number; // 0~100
  tags: string[];
}

export type AssetStatus = "idle" | "loading" | "done" | "error";

export interface Scene {
  id: string;
  text: string; // 자막/내레이션 문장
  imagePrompt: string;
  keywords: string[]; // 자막 강조 단어
  imageUrl?: string;
  imageStatus: AssetStatus;
  imageError?: string;
  audioUrl?: string;
  audioDuration?: number; // 초 (배속 적용 후)
  audioStatus: AssetStatus;
  audioError?: string;
}

export type TTSProvider = "openai" | "elevenlabs";

export interface VoiceSettings {
  provider: TTSProvider;
  voiceId: string;
  speed: number; // 1.0 ~ 1.35
}

export type SubtitleAnimation = "none" | "pop" | "fade" | "slide-up" | "bounce";
export type SubtitlePosition = "upper" | "center" | "lower";

export interface SubtitleStyle {
  presetId: string;
  font: string; // 폰트 패밀리 이름 (public/fonts 에 포함된 폰트)
  fontSize: number; // 1080x1920 기준 px
  textColor: string;
  outlineColor: string;
  outlineWidth: number;
  bgEnabled: boolean;
  bgColor: string;
  bgOpacity: number; // 0~1
  highlightColor: string;
  animation: SubtitleAnimation;
  position: SubtitlePosition;
  maxCharsPerLine: number;
}

export interface ImageStyle {
  stylePrompt: string; // 모든 장면 공통 화풍 프롬프트
}

export interface RenderOptions {
  kenBurns: boolean;
  bgmVolume: number;
  titleOverlay: boolean;
}

export interface ProjectState {
  projectId: string;
  title: string;
  stories: Story[];
  selectedStory?: Story;
  script: string;
  scenes: Scene[];
  voice: VoiceSettings;
  subtitle: SubtitleStyle;
  imageStyle: ImageStyle;
}

export interface RenderRequest {
  projectId: string;
  title: string;
  scenes: Scene[];
  subtitle: SubtitleStyle;
  options: RenderOptions;
}
