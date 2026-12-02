import Link from "next/link";

/**
 * 검토 대기 화면(기획서 5.4). AI가 제안한 보완·확인 항목은 확정된 오개념이 아니라 검토 대기 항목이며,
 * 사용자가 수용·수정·보류·삭제한다. AI 평가가 아직 없어서 지금은 빈 상태만 보여준다.
 */
export function ReviewItems() {
  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-4 py-6 md:gap-8 md:px-8 md:py-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-[22px] font-semibold leading-7 text-ink md:text-[28px] md:leading-9">검토 대기 항목</h1>
        <p className="text-[12px] leading-[18px] text-muted md:text-[14px] md:leading-5">
          AI 제안은 확정된 오개념이 아닙니다. 직접 확인해 수용·수정·보류하거나 삭제하세요.
        </p>
      </header>

      <section aria-label="검토 대기 목록" className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
        <p className="text-[16px] font-semibold leading-[22px] text-ink">아직 검토할 항목이 없어요</p>
        <p className="max-w-[420px] text-[13px] leading-5 text-muted">
          AI 확인 기능이 준비되면 제안이 여기에 모입니다. 항목마다 근거 유형(내 자료 / AI 일반 지식)과 해당 답안을 함께 보여드려요.
        </p>
        <Link
          href="/home"
          className="mt-2 inline-flex items-center justify-center rounded-full border border-brand bg-white px-4 py-2.5 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          오늘의 복습으로 가기
        </Link>
      </section>
    </div>
  );
}
