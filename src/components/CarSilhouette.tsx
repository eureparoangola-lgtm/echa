/** Side view of a car, used in the splash. Wheels spin while it drives in. */
export function CarSilhouette({ className = "" }: { className?: string }) {
  const wheel = (cx: number) => (
    <g className="wheel" style={{ transformOrigin: `${cx}px 31px`, animation: "spin-wheel 0.35s linear 4" }}>
      <circle cx={cx} cy={31} r={7} fill="#040f2b" stroke="white" strokeWidth={2.2} />
      <path d={`M${cx - 5} 31h10M${cx} 26v10`} stroke="#009dff" strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 96 40" className={className} aria-hidden>
      {/* body */}
      <path
        d="M6 30 L7 23 Q8 19 14 18 L28 16 L39 8 Q42 6 47 6 L64 6 Q69 6 72 9 L80 16 Q89 17 91 22 L91 30 Z"
        fill="white"
      />
      {/* windows */}
      <path d="M32 16 L41 10 Q43 9 46 9 L54 9 L54 16 Z" fill="#071d4f" />
      <path d="M57 9 L64 9 Q67 9 69 11 L74 16 L57 16 Z" fill="#071d4f" />
      {/* door line and headlight */}
      <path d="M55 17 L55 28" stroke="#071d4f" strokeWidth={1} opacity={0.4} />
      <rect x={86} y={19} width={5} height={3} rx={1.5} fill="#ffe7a3" />
      {wheel(24)}
      {wheel(74)}
    </svg>
  );
}
