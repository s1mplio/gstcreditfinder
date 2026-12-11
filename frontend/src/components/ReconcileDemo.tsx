import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { cx } from "./ui";
import { wholeRupees } from "../lib/format";

/*
  The landing page's one moment of motion: the shop's bills on the left,
  the government's GSTR-2B on the right. Rows pair up; the ones that
  don't turn red with the credit they cost. Fictional data.
*/

type Row = {
  supplier: string;
  bill: string;
  record: string | null;
  gst: number;
  outcome: "matched" | "missing" | "type" | "amount";
  note: string;
  atRisk: number;
};

const ROWS: Row[] = [
  { supplier: "Patel Oils", bill: "PO-1187", record: "PO-1187", gst: 4212, outcome: "matched", note: "Matched", atRisk: 0 },
  { supplier: "Sharma Traders", bill: "ST-0982", record: null, gst: 7650, outcome: "missing", note: "Supplier hasn't filed", atRisk: 7650 },
  { supplier: "Gupta Hardware", bill: "GH/26-27/0458", record: "458", gst: 2160, outcome: "matched", note: "Same bill, different number", atRisk: 0 },
  { supplier: "Mehta Packaging", bill: "MP-221", record: "MP-221", gst: 8037, outcome: "type", note: "Wrong tax type filed", atRisk: 8037 },
  { supplier: "Rao Electricals", bill: "RE-77", record: "RE-77", gst: 3600, outcome: "amount", note: "Filed ₹250 short", atRisk: 250 },
  { supplier: "Kumar Agencies", bill: "KA-310", record: "KA-310", gst: 1890, outcome: "matched", note: "Matched", atRisk: 0 },
];

const TOTAL = ROWS.reduce((sum, row) => sum + row.atRisk, 0);

function useCountUp(target: number, start: boolean, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, start, duration]);

  return value;
}

export default function ReconcileDemo() {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 0: rows only · 1..n: row i checked · n+1: total shown
  const [step, setStep] = useState(reduced ? ROWS.length + 1 : 0);

  useEffect(() => {
    if (reduced) return;
    const timers = ROWS.map((_, i) => setTimeout(() => setStep(i + 1), 700 + i * 420));
    timers.push(setTimeout(() => setStep(ROWS.length + 1), 700 + ROWS.length * 420 + 200));
    return () => timers.forEach(clearTimeout);
  }, [reduced]);

  const done = step > ROWS.length;
  const total = useCountUp(TOTAL, done && !reduced);
  const shownTotal = reduced ? TOTAL : total;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white text-text shadow-lift ring-1 ring-white/10" aria-label="Example: six bills checked against GSTR-2B, three with credit at risk">
      <div className="grid grid-cols-[1fr_1fr] border-b border-rule bg-paper text-[13px] font-medium text-muted">
        <div className="px-4 py-2.5 sm:px-5">Your purchase bills</div>
        <div className="border-l border-rule px-4 py-2.5 sm:px-5">GSTR-2B, filed by suppliers</div>
      </div>

      <ul>
        {ROWS.map((row, i) => {
          const checked = step > i;
          const bad = checked && row.outcome !== "matched";
          return (
            <li key={row.bill} className={cx("relative grid grid-cols-[1fr_1fr] border-b border-rule/70 transition-colors duration-500", bad && "bg-risk-soft/70")}>
              <div className="min-w-0 px-4 py-2.5 sm:px-5">
                <p className="truncate text-sm font-semibold">{row.supplier}</p>
                <p className="figures truncate text-[13px] text-muted">
                  {row.bill} <span className="text-rule">|</span> GST {wholeRupees(row.gst)}
                </p>
              </div>

              <div className="min-w-0 border-l border-rule/70 px-4 py-2.5 sm:px-5">
                {row.record ? (
                  <p className={cx("figures text-sm transition-opacity duration-300", checked ? "opacity-100" : "opacity-40")}>{row.record}</p>
                ) : (
                  <p className={cx("text-sm italic transition-opacity duration-300", checked ? "text-risk opacity-100" : "text-muted opacity-40")}>Not in GSTR-2B</p>
                )}
                <p
                  className={cx(
                    "truncate text-[13px] transition-all duration-500",
                    checked ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
                    bad ? "font-medium text-risk" : "text-safe"
                  )}
                >
                  {row.note}
                </p>
              </div>

              <span
                className={cx(
                  "absolute top-1/2 left-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-white ring-4 ring-white transition-all duration-300",
                  checked ? "scale-100 opacity-100" : "scale-50 opacity-0",
                  bad ? "bg-risk" : "bg-safe"
                )}
                aria-hidden
              >
                {bad ? <X className="size-3.5" strokeWidth={3} /> : <Check className="size-3.5" strokeWidth={3} />}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="flex items-end justify-between gap-4 px-4 py-4 sm:px-5">
        <div>
          <p className="text-[13px] text-muted">Credit you can't claim yet</p>
          <p className={cx("figures font-display text-3xl font-bold tracking-tight transition-colors duration-500 sm:text-4xl", done ? "text-risk" : "text-rule")}>
            {wholeRupees(shownTotal)}
          </p>
        </div>
        <p className={cx("max-w-[11rem] text-right text-[13px] text-muted transition-opacity duration-500", done ? "opacity-100" : "opacity-0")}>
          3 suppliers to chase, each with a message ready to send
        </p>
      </div>
    </div>
  );
}
