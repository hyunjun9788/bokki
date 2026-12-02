import type { RecentTopic } from "@/lib/mock-review";

/** 최근 학습 카드의 그림 미리보기(예시용 단순 도식). 실제로는 저장된 장면 스냅샷으로 바뀐다. */
export function TopicThumb({ kind }: { kind: RecentTopic["thumb"] }) {
  if (kind === "tree") {
    return (
      <svg viewBox="0 0 280 110" className="h-28 w-full" aria-hidden>
        <rect x="106" y="10" width="68" height="24" rx="4" fill="#EDE9FE" stroke="#5B44C4" strokeWidth="1.5" />
        <text x="140" y="26" textAnchor="middle" fontSize="10" fill="#1B1A24">B+ Tree</text>
        <path d="M125 34 80 52M155 34 200 52" stroke="#1B1A24" strokeWidth="1.2" />
        <rect x="46" y="52" width="68" height="22" rx="4" fill="#fff" stroke="#1B1A24" strokeWidth="1.2" />
        <text x="80" y="66" textAnchor="middle" fontSize="10" fill="#1B1A24">20</text>
        <rect x="166" y="52" width="68" height="22" rx="4" fill="#fff" stroke="#1B1A24" strokeWidth="1.2" />
        <text x="200" y="66" textAnchor="middle" fontSize="10" fill="#1B1A24">80</text>
        {[20, 82, 148, 210].map((x, i) => (
          <g key={x}>
            <rect x={x} y="84" width="52" height="18" rx="3" fill="#F8F7FA" stroke="#555366" />
            <text x={x + 26} y="96" textAnchor="middle" fontSize="9" fill="#1B1A24">
              {["10 | 20", "30 | 50", "60 | 80", "90 | 95"][i]}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 280 110" className="h-28 w-full" aria-hidden>
      {[
        { y: 14, fill: "#EDE9FE", stroke: "#5B44C4", t: "HTTP (응용 계층)" },
        { y: 42, fill: "#FFF8EB", stroke: "#B45309", t: "TCP (전송 계층)" },
        { y: 70, fill: "#EEF9F2", stroke: "#15803D", t: "IP (네트워크 계층)" },
      ].map((r) => (
        <g key={r.t}>
          <rect x="18" y={r.y} width="110" height="24" rx="4" fill={r.fill} stroke={r.stroke} strokeWidth="1.3" />
          <text x="73" y={r.y + 16} textAnchor="middle" fontSize="10" fill="#1B1A24">{r.t}</text>
        </g>
      ))}
      <path d="M136 26 154 54 136 82" fill="none" stroke="#555366" strokeWidth="1.2" />
      <text x="164" y="38" fontSize="9" fill="#1B1A24">• HTTP: 요청/응답</text>
      <text x="164" y="58" fontSize="9" fill="#1B1A24">• TCP: 연결, 순서 보장</text>
      <text x="164" y="78" fontSize="9" fill="#1B1A24">• IP: 패킷 라우팅</text>
    </svg>
  );
}
