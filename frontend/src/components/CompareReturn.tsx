import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import type { ItcPeriod } from "../lib/api";
import { parseAmount, periodName, rupees } from "../lib/format";
import { Banner, Button, ErrorText, Field, Input, Panel, Select, cx } from "./ui";

const HEADS = [
  ["igst", "IGST"],
  ["cgst", "CGST"],
  ["sgst", "SGST/UTGST"],
  ["cess", "Cess"],
] as const;

type Head = (typeof HEADS)[number][0];

/** GSTR-3B Table 4A(5) against the credit GSTR-2B allows, per tax head. */
export default function CompareReturn({ periods }: { periods: ItcPeriod[] }) {
  const [period, setPeriod] = useState(periods[0].period);
  const [claimed, setClaimed] = useState<Record<Head, string>>({ igst: "", cgst: "", sgst: "", cess: "" });
  const [rows, setRows] = useState<{ label: string; inTwoB: number; claimed: number; difference: number }[] | null>(null);
  const [error, setError] = useState("");

  function compare(e: FormEvent) {
    e.preventDefault();
    setError("");
    const available = periods.find((p) => p.period === period)!;
    const next = [];

    for (const [key, label] of HEADS) {
      const value = parseAmount(claimed[key]);
      if (value === null) {
        setError(`${label}: enter an amount in rupees, like 12500.50`);
        setRows(null);
        return;
      }
      next.push({ label, inTwoB: available[key], claimed: value, difference: value - available[key] });
    }
    setRows(next);
  }

  const excess = rows ? rows.reduce((sum, r) => sum + Math.max(r.difference, 0), 0) : 0;
  const unclaimed = rows ? rows.reduce((sum, r) => sum + Math.max(-r.difference, 0), 0) : 0;

  return (
    <Panel className="mt-12 p-5 sm:p-6">
      <h2 className="text-xl font-semibold">Compare with your GSTR-3B</h2>
      <p className="mt-0.5 max-w-2xl text-sm text-muted">
        Enter the credit claimed in GSTR-3B Table 4A(5), "All other ITC". Claiming more than GSTR-2B allows can bring a notice from the
        department.
      </p>

      <form onSubmit={compare} className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Return period" htmlFor="compare-period" className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Select id="compare-period" value={period} onChange={(e) => { setPeriod(e.target.value); setRows(null); }}>
            {periods.map((p) => (
              <option key={p.period} value={p.period}>
                {periodName(p.period)}
              </option>
            ))}
          </Select>
        </Field>
        {HEADS.map(([key, label]) => (
          <Field key={key} label={label} htmlFor={`compare-${key}`}>
            <Input
              id={`compare-${key}`}
              inputMode="decimal"
              placeholder="0"
              className="figures"
              value={claimed[key]}
              onChange={(e) => setClaimed({ ...claimed, [key]: e.target.value })}
            />
          </Field>
        ))}
        <Button type="submit" variant="secondary" className="col-span-2 sm:col-span-1">
          Compare
        </Button>
      </form>

      {error && (
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      )}

      {rows && (
        <div className="mt-6 space-y-4">
          <div className="overflow-hidden rounded-xl ring-1 ring-rule">
            <table className="figures w-full text-sm">
              <thead className="bg-paper text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">Tax</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">In GSTR-2B</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Claimed in 3B</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-4 py-2.5 text-right">{rupees(r.inTwoB)}</td>
                    <td className="px-4 py-2.5 text-right">{rupees(r.claimed)}</td>
                    <td className={cx("px-4 py-2.5 text-right font-semibold", r.difference > 0.5 ? "text-risk" : r.difference < -0.5 ? "text-safe" : "text-muted")}>
                      {r.difference > 0 ? "+" : ""}
                      {rupees(r.difference)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {excess > 0.5 ? (
            <Banner
              tone="risk"
              title={`${rupees(excess)} more claimed in GSTR-3B than GSTR-2B allows for ${periodName(period)}`}
              items={[
                "Check whether this is credit from credit notes, imports or ISD, which aren't counted here yet.",
                "If not, reverse the excess in your next GSTR-3B or be ready to explain it: the department issues DRC-01C notices for large differences.",
              ]}
            />
          ) : unclaimed > 0.5 ? (
            <Banner
              tone="safe"
              title={`${rupees(unclaimed)} available in GSTR-2B but not claimed`}
              items={["You can still claim it in a later GSTR-3B, before the Section 16(4) time limit."]}
            />
          ) : (
            <Banner tone="safe" icon={CheckCircle2} title="GSTR-3B matches GSTR-2B for this period." />
          )}
        </div>
      )}
    </Panel>
  );
}
