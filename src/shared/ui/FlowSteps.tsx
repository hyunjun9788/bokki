/** 복습 흐름 5단계. 화면 제목 위의 진행 표시와 순서를 맞춘다. */
export const FLOW_STEPS = ["주제 설정", "질문 선택", "복기", "AI 피드백", "다시 복습"] as const;

/** 제목 위에 놓는 작은 진행 표시. 지금 단계(current, 0부터)만 색과 굵기를 바꾼다. */
export function FlowSteps({ current, className = "" }: { current: 0 | 1 | 2 | 3 | 4; className?: string }) {
  return (
    <nav aria-label="복기 단계" className={className}>
      <ol className="flex flex-wrap items-center gap-x-1.5 text-[11px] leading-4">
        {FLOW_STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-1.5">
            {i > 0 && (
              <span aria-hidden className="text-line">
                ·
              </span>
            )}
            <span
              aria-current={i === current ? "step" : undefined}
              className={i === current ? "font-semibold text-brand" : "font-medium text-muted"}
            >
              {i + 1} {label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
