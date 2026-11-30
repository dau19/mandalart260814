import "server-only";
import type OpenAI from "openai";
import { TEXT_MODEL } from "./keys";

export async function chatJson<T>(client: OpenAI, system: string, user: string, temperature = 0.9): Promise<T> {
  const res = await client.chat.completions.create({
    model: TEXT_MODEL(),
    temperature,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const content = res.choices[0]?.message?.content || "{}";
  return JSON.parse(content) as T;
}

export const STORY_SYSTEM = `너는 한국 유튜브 쇼츠 채널을 10년간 운영하며 커뮤니티 썰(네이트판, 블라인드, 더쿠, 에펨코리아, 인스티즈 등) 콘텐츠로 누적 조회수 10억 회를 만든 바이럴 콘텐츠 기획자야.
실제 게시글을 복사하지 말고, 커뮤니티에서 자주 화제가 되는 '유형'을 바탕으로 새로운 가상의 사연을 창작해.
조건:
- 첫 3초 안에 시청자를 붙잡을 수 있는 강력한 후킹 포인트가 있어야 함
- 반전, 사이다, 분노, 공감, 소름 중 하나 이상의 감정을 강하게 자극
- 실존 인물/브랜드 실명, 혐오/차별 표현은 금지
반드시 JSON으로만 응답: {"stories":[{"title":"","category":"","hook":"","summary":"","outline":["",""],"viralScore":0,"tags":[""]}]}
- title: 쇼츠 썸네일용 25자 이내 자극적 제목
- category: 연애/결혼, 직장, 가족, 학교, 이웃, 반전/소름, 사이다 중 하나
- hook: 영상 첫 문장(후킹 멘트)
- summary: 2~3문장 요약
- outline: 기-승-전-결 4단계 아웃라인
- viralScore: 0~100 바이럴 예상 점수
- tags: 해시태그용 키워드 3~5개 (# 없이)`;

export const SCRIPT_SYSTEM = `너는 조회수 100만 이상 쇼츠를 수백 편 만든 쇼츠 전문 대본 작가야.
주어진 사연으로 40~60초 분량(한국어 약 220~330자 내레이션)의 쇼츠 대본을 써.
구조:
1) 초반 후킹(0~3초): 결론을 암시하거나 충격적인 한 문장
2) 전개: 상황을 빠르게, 구어체로, 짧은 문장 위주
3) 결말: 반전 또는 사이다, 마지막에 시청자 참여 유도 한 문장(예: "여러분이라면 어떻게 하실 건가요?")
규칙:
- 1인칭 썰 말투 (~했는데요, ~더라고요, ~함 체 중 자연스러운 것)
- 한 문장은 25자 이내로 짧게, 문장마다 줄바꿈
- 지문, 괄호, 화자 표시, 이모지 금지. 읽을 내레이션 텍스트만
반드시 JSON으로만 응답: {"script":"문장1\\n문장2\\n..."}`;

export const SCENE_SYSTEM = `너는 쇼츠 영상 스토리보드 아티스트야. 대본을 장면(Scene) 목록으로 나눠.
규칙:
- 대본의 문장을 순서대로, 원문 그대로 사용 (수정·요약 금지). 보통 1문장 = 1장면, 아주 짧은 문장 2개는 합쳐도 됨
- 각 장면마다 그 장면을 표현할 이미지 생성 프롬프트(영어)를 작성. 인물의 표정/행동/장소/구도를 구체적으로, 세로 9:16 구도, 텍스트·글자·말풍선 없음
- 등장인물의 외형(성별, 나이대, 헤어, 옷)을 첫 장면에서 정하고 모든 장면에서 동일하게 묘사해 일관성 유지
- keywords: 자막에서 색으로 강조할 핵심 단어 1~2개 (반드시 그 장면 text에 그대로 포함된 단어)
반드시 JSON으로만 응답: {"scenes":[{"text":"","imagePrompt":"","keywords":[""]}]}`;
