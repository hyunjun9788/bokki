import type { Metadata } from "next";
import Link from "next/link";
import { AppIcon } from "@/components/app/icons";
import { TopicThumb } from "@/components/app/TopicThumb";
import {
  BASIS_LABEL,
  RECENT_TOPICS,
  RECHECK_ITEMS,
  TODAY_REVIEWS,
  type DueTone,
} from "@/lib/mock-review";

export const metadata: Metadata = { title: "복습 홈" };

const TONE: Record<DueTone, string> = {
  now: "bg-bad-bg text-bad-fg",
  today: "bg-warn-bg text-warn-fg",
  soon: "bg-ok-bg text-ok-fg",
};

const card = "rounded-2xl border border-line bg-white p-5 md:p-6";
const basisChip = "rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900";

function SectionHead({ id, icon, title, sub }: { id?: string; icon: "book" | "calendar" | "warning"; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-brand">
        <AppIcon name={icon} size={22} />
      </span>
      <div>
        <h2 id={id} className="text-[18px] font-semibold leading-6 text-ink">
          {title}
        </h2>
        <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{sub}</p>
      </div>
    </div>
  );
}

/**
 * 복습 홈. 지금은 예시 데이터로만 그린다.
 * TODO(feat/review): DB 의 review_schedules / review_items 로 교체, 복습하기 버튼 연결.
 */
export default function AppHome() {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <p className="rounded-xl bg-warn-bg px-4 py-2 text-[12px] leading-[18px] text-warn-fg">
        개발 중이라 아래 내용은 예시예요. 아직 실제로 저장된 학습이 아니에요.
      </p>

      <section className={`${card} flex flex-col gap-4 md:flex-row md:items-center md:justify-between`}>
        <div className="flex flex-col gap-2">
          <h1 className="text-[28px] font-bold leading-9 tracking-[-0.25px] text-ink md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
            오늘도 한 번, 기억을 꺼내 볼까요?
          </h1>
          <p className="text-[16px] leading-6 text-muted">
            직접 그린 다이어그램으로 배운 내용을 다시 떠올리고, 확인이 필요한 부분을 살펴봐요.
          </p>
        </div>
        <Link
          href="/app/new"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white shadow-md hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <AppIcon name="plus" />새 학습 시작
        </Link>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="today-review" className={`${card} flex scroll-mt-6 flex-col gap-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionHead id="today-review" icon="calendar" title="오늘의 복습" sub="1일·3일·7일 간격을 기본으로 제안해요. 바꾸거나 건너뛸 수 있어요." />
              <span className="text-[12px] leading-[18px] text-muted tabular-nums">총 {TODAY_REVIEWS.length}개</span>
            </div>
            <ul className="grid gap-4 md:grid-cols-3">
              {TODAY_REVIEWS.map((r) => (
                <li key={r.id} className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-surface p-4">
                  <div className="flex flex-col gap-2">
                    <h3 className="text-[16px] font-semibold leading-[22px] text-ink">{r.title}</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-1 text-[11px] font-medium leading-[14px] ${TONE[r.tone]}`}>{r.due}</span>
                      <span className={basisChip}>{BASIS_LABEL[r.basis]}</span>
                    </div>
                    <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{r.hint}</p>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-brand-50 py-2 text-[12px] font-semibold leading-4 text-brand-900 opacity-60"
                  >
                    <AppIcon name="play" size={14} />
                    복습하기 · 준비 중
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="recent-study" className={`${card} flex scroll-mt-6 flex-col gap-4`}>
            <SectionHead id="recent-study" icon="book" title="최근 학습" sub="최근에 그린 다이어그램이에요. 필요할 때 다시 복습할 수 있어요." />
            <ul className="grid gap-4 md:grid-cols-2">
              {RECENT_TOPICS.map((t) => (
                <li key={t.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
                  <div className="rounded-lg border border-line bg-white p-2">
                    <TopicThumb kind={t.thumb} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[16px] font-semibold leading-[22px] text-ink">{t.title}</h3>
                    <div className="flex items-center justify-between gap-2 text-[12px] leading-[18px] text-muted">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className={basisChip}>{BASIS_LABEL[t.basis]}</span>
                        <span>시도 {t.attempts}회</span>
                      </span>
                      <span className="shrink-0">{t.when}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="recheck" className={`${card} flex scroll-mt-6 flex-col gap-4`}>
          <SectionHead id="recheck" icon="warning" title="다시 확인할 개념" sub="AI가 제안한 확인 대기 항목이에요. 확정된 오개념이 아니에요." />
          <ul className="flex flex-col gap-3">
            {RECHECK_ITEMS.map((c) => (
              <li key={c.id} className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-semibold leading-5 text-ink">{c.title}</p>
                  <span className="shrink-0 rounded-full bg-chip px-2 py-0.5 text-[11px] font-medium leading-4 text-muted">확인 대기</span>
                </div>
                <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{c.note}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={basisChip}>{BASIS_LABEL[c.basis]}</span>
                  {c.basis === "general" && (
                    <span className="rounded-md bg-warn-bg px-2 py-0.5 text-[11px] font-medium leading-4 text-warn-fg">교재 확인 필요</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[12px] leading-[18px] text-muted">수용·수정·보류·삭제는 검토 화면이 준비되면 여기서 할 수 있어요.</p>
        </section>
      </div>
    </div>
  );
}
