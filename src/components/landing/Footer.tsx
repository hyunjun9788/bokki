export function Footer() {
  return (
    <footer className="border-t border-line bg-white px-4 pb-6 pt-[25px] xl:px-0">
      <div className="mx-auto flex w-full max-w-[1024px] flex-col items-center justify-between gap-1 md:flex-row">
        <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">
          보끼와 복기 · 글과 그림으로 복습하는 서비스
        </p>
        {/* TODO: 시안의 임시 주소. 실제 문의 메일이 정해지면 교체 */}
        <p className="text-[11px] font-medium leading-4 text-muted">hello@bokkibokgi.kr</p>
      </div>
    </footer>
  );
}
