"use client";
import { useState } from "react";
import { MONTHS, php } from "@/lib/format";

const W = 720, H = 240, PAD = { l: 64, r: 12, t: 12, b: 28 };
const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;

function ticks(min: number, max: number) {
  const span = max - min || 1;
  const step = 10 ** Math.floor(Math.log10(span / 4));
  const nice = [1, 2, 5, 10].map((m) => m * step).find((s) => span / s <= 5)!;
  const out = [];
  for (let v = Math.floor(min / nice) * nice; v <= max + 1e-9; v += nice) out.push(v);
  return out;
}
const short = (n: number) => (Math.abs(n) >= 1000 ? `${php(n / 1000)}k` : php(n));

function Frame({ ys, y, children, hover, setHover, tip }: { ys: number[]; y: (v: number) => number; children: React.ReactNode; hover: number | null; setHover: (i: number | null) => void; tip: React.ReactNode }) {
  const col = iw / 12;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" onMouseLeave={() => setHover(null)}>
        {ys.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--rule)" strokeWidth={v === 0 ? 1.5 : 0.75} />
            <text x={PAD.l - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--ink-soft)">{short(v)}</text>
          </g>
        ))}
        {MONTHS.map((m, i) => (
          <text key={m} x={PAD.l + col * (i + 0.5)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--ink-soft)">{m}</text>
        ))}
        {hover !== null && <rect x={PAD.l + col * hover} y={PAD.t} width={col} height={ih} fill="var(--rule)" opacity={0.35} />}
        {children}
        {MONTHS.map((m, i) => (
          <rect key={m} x={PAD.l + col * i} y={0} width={col} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-md border border-rule bg-leaf px-3 py-2 text-sm shadow-sm"
          style={{ left: `${((PAD.l + col * (hover + 0.5)) / W) * 100}%`, transform: hover > 6 ? "translateX(-105%)" : "translateX(5%)" }}>
          <p className="font-semibold">{MONTHS[hover]}</p>
          {tip}
        </div>
      )}
    </div>
  );
}

export function IncomeExpenseChart({ income, expense }: { income: number[]; expense: number[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const ys = ticks(0, Math.max(1, ...income, ...expense));
  const top = ys[ys.length - 1];
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  const col = iw / 12, bw = Math.min(18, col / 2 - 4);
  const bar = (v: number, x: number, c: string) => {
    const h = Math.max(0, y(0) - y(Math.max(0, v)));
    return h > 0 && <path d={`M${x} ${y(0)}V${y(0) - h + 3}q0 -3 3 -3h${bw - 6}q3 0 3 3V${y(0)}Z`} fill={c} />;
  };
  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold">Income and expenses by month</span>
        <span className="flex gap-4 text-sm text-ink-soft">
          <span className="flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-sm bg-income" />Income</span>
          <span className="flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-sm bg-expense" />Expenses</span>
        </span>
      </figcaption>
      <Frame ys={ys} y={y} hover={hover} setHover={setHover}
        tip={<><p>Income {php(income[hover ?? 0])}</p><p>Expenses {php(expense[hover ?? 0])}</p></>}>
        {MONTHS.map((m, i) => {
          const cx = PAD.l + col * (i + 0.5);
          return <g key={m}>{bar(income[i], cx - bw - 1, "var(--income)")}{bar(expense[i], cx + 1, "var(--expense)")}</g>;
        })}
      </Frame>
    </figure>
  );
}

export function BalanceChart({ ending, starting }: { ending: number[]; starting: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const ys = ticks(Math.min(0, ...ending), Math.max(1, ...ending));
  const lo = ys[0], hi = ys[ys.length - 1];
  const y = (v: number) => PAD.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const col = iw / 12;
  const pts = ending.map((v, i) => [PAD.l + col * (i + 0.5), y(v)] as const);
  return (
    <figure>
      <figcaption className="mb-2 font-semibold">Balance at the end of each month</figcaption>
      <Frame ys={ys} y={y} hover={hover} setHover={setHover}
        tip={<><p>Balance {php(ending[hover ?? 0])}</p><p className="text-ink-soft">Change {php(ending[hover ?? 0] - (hover ? ending[hover - 1] : starting))}</p></>}>
        <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
        {pts.map(([x, py], i) => (
          <circle key={i} cx={x} cy={py} r={hover === i ? 5 : 4} fill={ending[i] < 0 ? "var(--stamp)" : "var(--ink)"} stroke="var(--leaf)" strokeWidth={2} />
        ))}
      </Frame>
    </figure>
  );
}
