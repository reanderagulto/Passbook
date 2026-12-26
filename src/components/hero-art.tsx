// A ballpoint sketch of the year with a highlighted month and a sticky note.
export function HeroArt() {
  const bars = [52, 58, 61, 80, 54, 56, 52, 53, 57, 58, 56, 72];
  return (
    <div className="absolute inset-x-6 top-8 h-[50%] sm:inset-x-14">
      <svg viewBox="0 0 600 340" className="h-full w-full" aria-hidden>
        <g fill="none" stroke="var(--accent)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 290 C200 292 400 288 560 291" />
          {bars.map((h, i) => {
            const x = 60 + i * 41, top = 290 - h * 2.6;
            return <path key={i} d={`M${x} 290 L${x + 1} ${top} L${x + 22} ${top + 1} L${x + 23} 290`} />;
          })}
          <path d="M60 160 C150 150 230 120 300 118 S470 70 560 52" stroke="var(--expense)" strokeDasharray="1 7" strokeWidth={3} />
        </g>
        <rect x="181" y="70" width="34" height="222" fill="var(--hl)" opacity={0.7} transform="rotate(-2 198 180)" />
        <g transform="rotate(4 470 150)">
          <rect x="400" y="100" width="172" height="110" fill="var(--sticky)" />
          <text x="415" y="142" fontSize="19" fontWeight="600" fill="#1b2a4e">Rent due 5th</text>
          <text x="415" y="176" fontSize="19" fontWeight="600" fill="#1b2a4e">Bonus in Dec!</text>
        </g>
      </svg>
    </div>
  );
}
