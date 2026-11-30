# Shorts Auto Studio

커뮤니티 사연·썰 기반 유튜브 쇼츠를 자동으로 만드는 웹 앱입니다.
사연 찾기 → 대본 → 장면 이미지 → 음성(TTS) → 자막 & 효과 → 내보내기(MP4 / CapCut 패키지) 6단계로 진행하며,
화면 오른쪽의 9:16 미리보기에서 결과물을 실시간으로 확인할 수 있습니다.

## 기능

| 탭 | 기능 |
|---|---|
| 1. 사연 찾기 | GPT로 바이럴 가능성 높은 사연 주제·후킹·기승전결 아웃라인 생성 (카테고리/키워드 필터, 바이럴 점수) |
| 2. 대본 | 40~60초 쇼츠 대본 자동 작성 (후킹 → 전개 → 결말), 자유 편집 에디터, 예상 길이 표시, "장면 분할 및 이미지 생성" |
| 3. 장면 이미지 | 장면별 DALL-E 3 (또는 Flux/fal.ai) 9:16 이미지 자동 생성, 프롬프트 수정·재생성, 직접 업로드(드래그 앤 드롭), 장면 추가/삭제 |
| 4. 음성 (TTS) | OpenAI TTS / ElevenLabs, 성우 선택, 배속 1.0~1.35x, 장면별 재생·재생성 |
| 5. 자막 & 효과 | 자막 프리셋 5종, 폰트·크기·글자색·테두리·배경 박스·핵심 단어 강조색·애니메이션(팝/바운스/페이드/슬라이드)·위치, 장면별 강조 단어 |
| 6. 내보내기 & 편집 | FFmpeg로 1080×1920 MP4 렌더링 (Ken Burns 줌, 상단 제목, ASS 자막), CapCut용 에셋 패키지 zip (이미지·음성·SRT·ASS·폰트·타임라인), 업로드용 설명/해시태그 |

API 키가 없으면 **데모 모드**(샘플 사연, 그라디언트 이미지, 무음 오디오)로 전체 흐름과 렌더링을 체험할 수 있습니다.

## 실행 방법

필요: Node.js 18.18 이상, FFmpeg(ffprobe 포함, libass 지원 빌드)

```bash
# FFmpeg 설치 예시
# macOS:   brew install ffmpeg
# Windows: winget install Gyan.FFmpeg
# Ubuntu:  sudo apt install ffmpeg

npm install
cp .env.example .env.local   # 키 입력 (또는 앱의 "API 키 · 설정"에서 입력)
npm run dev                  # http://localhost:3000
```

### 환경 변수 (`.env.local`)

| 이름 | 설명 |
|---|---|
| `OPENAI_API_KEY` | GPT(사연·대본·장면 분할), DALL-E 3, TTS |
| `ELEVENLABS_API_KEY` | ElevenLabs TTS (선택) |
| `FAL_KEY` | Flux 이미지 생성 (선택) |
| `OPENAI_TEXT_MODEL` | 기본 `gpt-4o` |
| `OPENAI_IMAGE_MODEL` | 기본 `dall-e-3` (`gpt-image-1`도 가능) |
| `OPENAI_TTS_MODEL` | 기본 `tts-1-hd` |
| `ELEVENLABS_MODEL` | 기본 `eleven_multilingual_v2` |
| `FFMPEG_PATH`, `FFPROBE_PATH` | PATH에 없을 때 실행 파일 경로 |

키는 코드에 하드코딩하지 않습니다. 앱 설정 화면에서 입력한 키는 브라우저(localStorage)에만 저장되고 요청 헤더로 서버에 전달되며, 비어 있으면 서버 환경 변수를 사용합니다.

## 구조

```
app/
  page.tsx                 메인 스튜디오
  api/stories              사연 생성 (GPT)
  api/script               대본 생성 (GPT)
  api/scenes               장면 분할 + 이미지 프롬프트 (GPT)
  api/image                DALL-E 3 / Flux 이미지
  api/upload               사용자 이미지 업로드
  api/tts                  OpenAI TTS / ElevenLabs
  api/voices               ElevenLabs 보이스 목록
  api/render               FFmpeg 렌더링 작업 (진행률 폴링)
  api/package              CapCut 에셋 패키지 zip
components/
  studio.tsx               사이드바 + 탭 + 미리보기 레이아웃
  preview.tsx              9:16 실시간 미리보기 (재생·타임라인·쇼츠 UI 가이드)
  tabs/*                   6개 탭 화면
lib/
  subtitles.ts             자막 분할·타이밍, SRT/ASS 생성 (미리보기와 렌더링이 같은 로직 사용)
  server/render.ts         FFmpeg 파이프라인
public/fonts/              자막용 한글 폰트 (OFL 라이선스: 검은고딕, 도현, 주아, 고딕 A1, 나눔고딕)
.data/                     생성된 이미지·음성·영상 (git 제외)
```

## 렌더링 파이프라인

1. 장면별 이미지 → 1080×1920 크롭 + Ken Burns 줌(장면마다 인/아웃 교차) 클립
2. 장면별 음성을 장면 길이에 맞춰 패딩 후 연결, 라우드니스 정규화(-14 LUFS)
3. 자막을 최대 2줄 단위로 나누고 글자 수 비율로 타이밍 배분 → ASS (강조 색, 애니메이션 태그)
4. 클립 연결 + 음성 + 자막(번들 폰트) → H.264/AAC MP4
