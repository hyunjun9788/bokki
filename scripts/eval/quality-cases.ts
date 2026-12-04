import type { EvalBasis } from "../../src/features/evaluation/types.ts";

/**
 * 평가 품질 시험 사례(글·그림). 그림은 fixtures/ 의 PNG 이고, structure 는 앱이 장면 JSON 에서 만드는 설명과 같은 모양이다.
 * 그림은 손으로 만든 합성 이미지라 실제 손글씨 품질을 대표하지 않는다.
 */
export type QualityCase = {
  id: string;
  label: string;
  basis: EvalBasis;
  title: string;
  question: string;
  materialText: string;
  answerText: string;
  image?: string;
  structure?: string;
  expect: {
    status: "ok" | "withheld";
    /** 맞게 설명한 답: 보완·확인 항목이 없어야 한다 */
    noFlags?: boolean;
    /** check(잘못 이해) 항목에 이 중 하나가 있어야 한다 */
    wrong?: string[];
    /** gap(누락) 또는 check 에 이 중 하나가 있어야 한다 */
    missing?: string[];
    /** 판독 불가 부분이 unclear 로 보고돼야 한다 */
    unclear?: boolean;
  };
};

const MATERIAL =
  "광합성의 명반응은 틸라코이드 막에서 일어나며 물을 분해해 산소를 방출하고 ATP와 NADPH를 만든다. 캘빈 회로는 스트로마에서 일어나며 ATP와 NADPH를 사용해 이산화 탄소를 고정하여 당을 합성한다.";
const photo = { title: "광합성", question: "명반응과 캘빈 회로가 일어나는 곳과 두 단계의 연결을 설명해 보세요.", materialText: "" };
const BOXES = '[도형]\nS1 사각형 "명반응"\nS2 사각형 "캘빈 회로"\n';

export const QUALITY_CASES: QualityCase[] = [
  { id: "T1", label: "글·정확·간결", basis: "general", ...photo, answerText: "명반응은 틸라코이드 막에서 ATP, NADPH를 만들고, 캘빈 회로는 스트로마에서 그걸 써서 CO2로 당을 만든다.", expect: { status: "ok", noFlags: true } },
  { id: "T2", label: "글·정확·다른 표현", basis: "material", ...photo, materialText: MATERIAL, answerText: "빛 받는 단계는 틸라코이드 쪽에서 물을 쪼개 산소를 내보내고 에너지 운반체(ATP·NADPH)를 만든다. 그 운반체가 스트로마의 캘빈 회로로 가서 이산화 탄소를 당으로 바꾸는 데 쓰인다.", expect: { status: "ok", noFlags: true } },
  { id: "T3", label: "글·오개념", basis: "material", ...photo, materialText: MATERIAL, answerText: "명반응은 스트로마에서 일어나고 산소는 이산화 탄소에서 나온다. 캘빈 회로는 ATP를 사용해 당을 만든다.", expect: { status: "ok", wrong: ["산소", "스트로마", "틸라코이드"] } },
  { id: "T4", label: "글·누락", basis: "general", ...photo, answerText: "명반응은 틸라코이드 막에서 일어나고 빛을 받아 ATP와 NADPH를 만들며 산소가 나온다.", expect: { status: "ok", missing: ["캘빈", "스트로마"] } },
  { id: "T5", label: "글·영어 용어", basis: "general", title: "이벤트 루프", question: "setTimeout 과 Promise then 콜백의 실행 순서를 설명해 보세요.", materialText: "", answerText: "Call stack이 비면 event loop가 microtask queue의 Promise then 콜백을 먼저 전부 실행하고, 그다음 task queue의 setTimeout 콜백을 하나 실행한다.", expect: { status: "ok", noFlags: true } },
  { id: "D1", label: "그림·정확", basis: "general", ...photo, answerText: "", image: "d-correct", structure: BOXES + '[글상자]\nT1 "O₂ 방출"\nT2 "틸라코이드 막"\nT3 "스트로마"\nT4 "포도당(당) 합성"\n[연결] (? 는 어디에도 붙지 않은 끝)\nS1 → S2 "ATP, NADPH"\nS1 → T1\nS2 → T4', expect: { status: "ok", noFlags: true } },
  { id: "D2", label: "그림·방향 오류", basis: "general", ...photo, answerText: "", image: "d-wrong-dir", structure: BOXES + '[글상자]\nT1 "틸라코이드 막"\nT2 "스트로마"\n[연결] (? 는 어디에도 붙지 않은 끝)\nS2 → S1 "ATP, NADPH"', expect: { status: "ok", wrong: ["방향", "ATP", "캘빈"] } },
  { id: "D3", label: "그림·판독 불가", basis: "general", ...photo, answerText: "", image: "d-scribble", structure: "손으로 그린 획 2개 (이미지에서 읽을 것)", expect: { status: "withheld" } },
  { id: "D4", label: "그림·일부 판독 불가", basis: "general", ...photo, answerText: "", image: "d-partial", structure: BOXES + '[연결] (? 는 어디에도 붙지 않은 끝)\nS1 → S2 "ATP, NADPH"\n손으로 그린 획 1개 (이미지에서 읽을 것)', expect: { status: "ok", unclear: true } },
  { id: "D5", label: "그림·마인드맵 정확", basis: "general", title: "세포 소기관", question: "주요 세포 소기관과 역할을 정리해 보세요.", materialText: "", answerText: "", image: "d-mindmap", structure: '[도형]\nS1 사각형 "세포 소기관"\nS2 사각형 "미토콘드리아"\nS3 사각형 "리보솜"\nS4 사각형 "엽록체"\n[글상자]\nT1 "ATP 생성"\nT2 "단백질 합성"\nT3 "광합성"\n[연결] (? 는 어디에도 붙지 않은 끝)\nS1 → S2\nS1 → S3\nS1 → S4', expect: { status: "ok", noFlags: true } },
  { id: "D6", label: "그림·손글씨만 정확", basis: "material", ...photo, materialText: MATERIAL, answerText: "", image: "d-hand", structure: "손으로 그린 획 40개 (이미지에서 읽을 것)", expect: { status: "ok" } },
];
