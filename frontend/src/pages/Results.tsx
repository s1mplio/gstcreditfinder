import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Download, FileWarning, ShieldCheck, Users } from "lucide-react";
import { api, type Check, type Result } from "../lib/api";
import { deadlineText, formatDate, formatTime, periodLabel, rupees, wholeRupees } from "../lib/format";
import { AppPage } from "../components/layout";
import { Badge, Banner, PageLoader, Panel, Toggle, buttonClass, cx } from "../components/ui";
import { useToast } from "../components/feedback";
import Reminders from "../components/Reminders";
import CompareReturn from "../components/CompareReturn";

const SAFE_STATUSES = new Set(["matched"]);
const REVIEW_STATUSES = new Set(["probable_match", "duplicate_bill"]);

function tone(item: { status: string; at_risk?: number | null }): "risk" | "safe" | "warn" | "info" {
  if (item.at_risk) return "risk";
  if (SAFE_STATUSES.has(item.status)) return "safe";
  if (REVIEW_STATUSES.has(item.status)) return "warn";
  return "info";
}

const DOT = { risk: "bg-risk", safe: "bg-safe", warn: "bg-marigold", info: "bg-ink" };

export default function Results() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();
  const [check, setCheck] = useState<Check | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const listRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    api<Check>(`/api/checks/${id}`)
      .then(setCheck)
      .catch((err) => {
        toast((err as Error).message, "error");
        navigate("/dashboard", { replace: true });
      });
  }, [id, navigate, toast]);

  const visible = useMemo(() => {
    if (!check) return [];
    return check.results.filter((r) => (filter ? r.status === filter : showAll || r.needs_action));
  }, [check, filter, showAll]);

  if (!check) return <AppPage><PageLoader /></AppPage>;

  const records = check.counts.reduce((sum, c) => sum + c.count, 0);
  const problems = check.counts.filter((c) => c.needs_action).reduce((sum, c) => sum + c.count, 0);
  const totalGst = check.claimable + check.total_at_risk;
  const riskShare = totalGst ? (check.total_at_risk / totalGst) * 100 : 0;
  const stuck = check.counts.filter((c) => c.at_risk).sort((a, b) => (b.at_risk || 0) - (a.at_risk || 0));
  const largest = stuck[0]?.at_risk || 1;
  const clean = check.total_at_risk === 0;

  function pick(status: string) {
    const next = filter === status ? null : status;
    setFilter(next);
    if (status === "matched") setShowAll(true);
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  const listTitle = filter ? check.counts.find((c) => c.status === filter)?.label : showAll ? "All bills" : "Problems to fix";

  const download = (
    <a href={`/api/checks/${check.check_id}/report`} download className={buttonClass("primary", "md")}>
      <Download className="size-4" /> Download Excel report
    </a>
  );

  return (
    <AppPage mobileAction={<a href={`/api/checks/${check.check_id}/report`} download className={buttonClass("primary", "lg", "w-full")}><Download className="size-4" /> Download Excel report</a>}>
      <Link to={`/business/${check.business_id}?tab=history`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-text">
        <ArrowLeft className="size-4" /> Back to {check.buyer_name}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-muted">GSTR-2B check for {periodLabel(check.period_text)}</p>
          <h1 className="mt-1 text-3xl font-bold break-words sm:text-4xl">{check.buyer_name}</h1>
          <p className="figures mt-1.5 text-sm text-muted">
            {check.buyer_gstin && <>GSTIN {check.buyer_gstin}, </>}checked {formatTime(check.created)}
          </p>
        </div>
        <div className="hidden sm:block">{download}</div>
      </div>

      <div className="mt-6 space-y-3">
        {check.recovered && check.recovered.amount > 0 && (
          <Banner
            tone="safe"
            title={`${rupees(check.recovered.amount)} recovered since your last check`}
            items={check.recovered.items.map((i) => `${i.supplier_name || i.supplier_gstin}, invoice ${i.bill_number}: ${rupees(i.amount)} now in GSTR-2B`)}
          />
        )}
        {check.urgent.length > 0 && (
          <Banner
            tone="risk"
            icon={CalendarClock}
            title={`${check.urgent.length} ${check.urgent.length === 1 ? "bill is" : "bills are"} at or near the claim deadline`}
            items={check.urgent.map(
              (i) => `${i.supplier_name || i.supplier_gstin}, invoice ${i.bill_number}: ${rupees(i.at_risk)}. ${deadlineText(i.deadline, i.days_left)}`
            )}
          />
        )}
      </div>

      {/* Summary */}
      <Panel className="mt-6 overflow-hidden">
        <div className="grid lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <p className="text-muted">{clean ? "Every bill is in GSTR-2B" : "GST credit you can't claim yet"}</p>
            <p className={cx("figures mt-1 font-display text-5xl font-bold tracking-tight sm:text-6xl", clean ? "text-safe" : "text-risk")}>
              {rupees(check.total_at_risk)}
            </p>
            <p className="mt-2 max-w-md text-sm text-muted">
              {clean ? "Nothing to chase this time. The credit is safe to claim." : "Fix these bills with your suppliers before the claim deadline to get this credit back."}
            </p>

            {totalGst > 0 && (
              <div className="mt-6">
                <div className="flex h-3 overflow-hidden rounded-full bg-safe" role="img" aria-label={`${Math.round(riskShare)}% of the GST on your bills is at risk`}>
                  <span className="h-full bg-risk" style={{ width: `${riskShare}%` }} />
                </div>
                <div className="figures mt-2 flex justify-between text-[13px] text-muted">
                  <span>
                    <span className="mr-1.5 inline-block size-2 rounded-full bg-risk" aria-hidden />
                    At risk {Math.round(riskShare)}%
                  </span>
                  <span>
                    Safe to claim {wholeRupees(check.claimable)}
                    <span className="ml-1.5 inline-block size-2 rounded-full bg-safe" aria-hidden />
                  </span>
                </div>
              </div>
            )}
          </div>

          <dl className="grid grid-cols-3 border-t border-rule bg-paper/60 lg:grid-cols-1 lg:border-t-0 lg:border-l">
            {[
              { icon: ShieldCheck, label: "Safe to claim", value: wholeRupees(check.claimable), note: "Confirmed in GSTR-2B" },
              { icon: FileWarning, label: "Bills to fix", value: String(problems), note: `of ${records} records checked` },
              { icon: Users, label: "Suppliers to chase", value: String(check.reminders.length), note: check.urgent.length ? `${check.urgent.length} near the deadline` : "None near the deadline" },
            ].map((s, i) => (
              <div key={s.label} className={cx("px-4 py-5 sm:px-6", i > 0 && "border-l border-rule lg:border-t lg:border-l-0")}>
                <dt className="flex items-center gap-1.5 text-[13px] text-muted">
                  <s.icon className="hidden size-4 sm:block" aria-hidden />
                  {s.label}
                </dt>
                <dd className="figures mt-0.5 font-display text-xl font-bold sm:text-2xl">{s.value}</dd>
                <dd className="hidden text-[13px] text-muted sm:block">{s.note}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Panel>

      {(check.register_errors.length > 0 || check.register_warnings.length > 0 || check.skipped.length > 0) && (
        <div className="mt-6 space-y-3">
          {check.register_errors.length > 0 && <Banner tone="warn" title="Rows skipped in your purchase register" items={check.register_errors} />}
          {check.register_warnings.length > 0 && <Banner tone="warn" title="Bills to double-check: amounts don't add up" items={check.register_warnings} />}
          {check.skipped.length > 0 && <Banner tone="info" title="Not checked yet" items={check.skipped} />}
        </div>
      )}

      {/* Breakdown */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Where the credit is stuck</h2>
          <p className="text-sm text-muted">Select a problem to see its bills</p>
          {stuck.length === 0 ? (
            <p className="mt-6 text-sm text-safe">No credit at risk. Every bill matched.</p>
          ) : (
            <ul className="mt-5 space-y-1">
              {stuck.map((c) => (
                <li key={c.status}>
                  <button
                    type="button"
                    onClick={() => pick(c.status)}
                    aria-pressed={filter === c.status}
                    className={cx(
                      "grid w-full grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-4 rounded-lg px-2 py-2 text-left text-sm transition-colors sm:grid-cols-[12rem_1fr_7.5rem]",
                      filter === c.status ? "bg-risk-soft" : "hover:bg-paper"
                    )}
                  >
                    <span className="truncate font-medium">{c.label}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-paper ring-1 ring-rule">
                      <span className="block h-full rounded-full bg-risk" style={{ width: `${((c.at_risk || 0) / largest) * 100}%` }} />
                    </span>
                    <span className="figures text-right font-semibold text-risk">{rupees(c.at_risk)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Bills by result</h2>
          <ul className="mt-4 divide-y divide-rule">
            {check.counts.map((c) => (
              <li key={c.status}>
                <button
                  type="button"
                  onClick={() => pick(c.status)}
                  aria-pressed={filter === c.status}
                  className={cx("flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm transition-colors", filter === c.status ? "bg-ink-soft" : "hover:bg-paper")}
                >
                  <span className={cx("size-2.5 rounded-full", DOT[tone(c)])} aria-hidden />
                  <span className="flex-1">{c.label}</span>
                  <span className="figures font-semibold">{c.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {check.reminders.length > 0 && <Reminders check={check} onChange={setCheck} />}

      {check.itc_2b && check.itc_2b.length > 0 && <CompareReturn periods={check.itc_2b} />}

      {/* Bill list */}
      <div className="mt-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 ref={listRef} className="scroll-mt-24 text-2xl font-bold">{listTitle}</h2>
          <p className="text-sm text-muted">
            {visible.length} {visible.length === 1 ? "bill" : "bills"}
            {filter && (
              <>
                {" "}
                <button type="button" onClick={() => setFilter(null)} className="ml-1 font-medium text-ink hover:underline">
                  Clear filter
                </button>
              </>
            )}
          </p>
        </div>
        {!filter && <Toggle id="show-all" checked={showAll} onChange={setShowAll} label="Show matched bills" />}
      </div>

      <div className="mt-4 space-y-3">
        {visible.length === 0 ? (
          <Panel className="p-8 text-center text-muted">Nothing here. Every bill matched GSTR-2B.</Panel>
        ) : (
          visible.map((r, i) => <ResultRow key={`${r.status}-${r.supplier_gstin}-${r.bill_number ?? r.gstr2b_number}-${i}`} result={r} />)
        )}
      </div>

      <p className="mt-10 text-center text-[13px] text-muted">
        This report checks your data against GSTR-2B. It is not tax advice: confirm credit decisions with your Chartered Accountant.
      </p>
    </AppPage>
  );
}

function ResultRow({ result }: { result: Result }) {
  const t = tone(result);
  const number = result.bill_number || result.gstr2b_number;
  const gst = result.bill_gst ?? result.gstr2b_gst;
  const late = (result.days_left ?? 999) <= 60;

  return (
    <article className="relative overflow-hidden rounded-xl bg-white p-4 pl-5 shadow-panel ring-1 ring-rule/70 sm:p-5 sm:pl-6">
      <span className={cx("absolute inset-y-0 left-0 w-1", result.at_risk > 0 ? "bg-risk" : "bg-transparent")} aria-hidden />
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <Badge tone={t}>{result.label}</Badge>
          <span className="font-semibold">{result.supplier_name || result.supplier_gstin}</span>
        </div>
        {result.at_risk > 0 && (
          <p className="figures shrink-0 text-right font-display text-lg leading-tight font-bold text-risk sm:text-xl">
            {rupees(result.at_risk)}
            <span className="block font-sans text-[13px] font-normal text-muted">at risk</span>
          </p>
        )}
      </div>
      <p className="figures mt-1.5 text-sm text-muted">
        Invoice {number}, {formatDate(result.invoice_date)}
        {gst !== null && <>, GST {rupees(gst)}</>}
        <span className="block sm:ml-1.5 sm:inline">({result.supplier_gstin})</span>
      </p>
      {result.needs_action && <p className="mt-2 text-sm font-medium text-ink">{result.action}</p>}
      {(result.notes.length > 0 || (result.deadline && result.at_risk > 0)) && (
        <ul className="mt-2 space-y-0.5 text-[13px] text-muted">
          {result.notes.map((note, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-muted/50" aria-hidden />
              {note}
            </li>
          ))}
          {result.deadline && result.at_risk > 0 && (
            <li className={cx("flex gap-2", late && "font-medium text-risk")}>
              <span className="mt-2 size-1 shrink-0 rounded-full bg-current opacity-50" aria-hidden />
              {deadlineText(result.deadline, result.days_left)}
            </li>
          )}
        </ul>
      )}
    </article>
  );
}
