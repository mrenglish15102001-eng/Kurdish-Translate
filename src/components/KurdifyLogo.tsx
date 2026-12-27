export function KurdifyLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Kurdify logo"
      className="shrink-0"
    >
      {/* Background rounded tile with subtle charcoal contrast */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        className="fill-[#111827] dark:fill-[#1C2333]"
      />
      {/* Subtle Kurdish flag accent arcs representing bidirectional translation */}
      <path
        d="M9 14.5C12.2 10.2 16.5 8 20.8 8C26.5 8 30.8 11.4 32 16"
        stroke="#ED1C24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M31 25.5C27.8 29.8 23.5 32 19.2 32C13.5 32 9.2 28.6 8 24"
        stroke="#009639"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Stylized 12-ray golden sun core inspired by the Kurdish sun emblem */}
      <g transform="translate(20, 20)" stroke="#F7C843" strokeWidth="1.6" strokeLinecap="round">
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const x1 = Math.cos(angle) * 5.2;
          const y1 = Math.sin(angle) * 5.2;
          const x2 = Math.cos(angle) * 8.4;
          const y2 = Math.sin(angle) * 8.4;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      <circle cx="20" cy="20" r="3.9" fill="#F7C843" />
    </svg>
  );
}
