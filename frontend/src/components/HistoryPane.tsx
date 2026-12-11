import { useNavigate } from "react-router-dom";
import { Download, History, Trash2 } from "lucide-react";
import { api, type Business, type CheckSummary } from "../lib/api";
import { useSession } from "../lib/session";
import { formatTime, periodLabel, rupees } from "../lib/format";
import { Button, EmptyState, Panel, buttonClass, cx } from "./ui";
import { useConfirm, useToast } from "./feedback";

export default function HistoryPane({ business, checks, reload }: { business: Business; checks: CheckSummary[]; reload: () => void }) {
  const { refresh, isCA } = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();

  async function removeCheck(check: CheckSummary) {
    const ok = await confirm({
      title: "Delete this check?",
      body: `The saved results and Excel report for ${periodLabel(check.period_text)} will be removed.`,
      confirmLabel: "Delete check",
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/checks/${check.id}`, { method: "DELETE" });
      toast("Check deleted");
      reload();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function removeBusiness() {
    const ok = await confirm({
      title: `Remove ${business.name}?`,
      body: "This deletes the business, its saved bills and every check. It cannot be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/businesses/${business.id}`, { method: "DELETE" });
      await refresh();
      toast(`${business.name} removed`);
      navigate("/dashboard");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        {checks.length === 0 ? (
          <EmptyState icon={History} title="No checks yet">
            Run the first check and it will be saved here, so next month you can see which credit came back.
          </EmptyState>
        ) : (
          <>
            <div className="hidden grid-cols-[1.6fr_1fr_1fr_1fr_auto] gap-4 border-b border-rule bg-paper px-6 py-3 text-[13px] font-medium text-muted md:grid">
              <span>Period</span>
              <span>Checked on</span>
              <span className="text-right">At risk</span>
              <span className="text-right">Recovered</span>
              <span className="w-[220px]" />
            </div>
            <ul className="divide-y divide-rule">
              {checks.map((check) => (
                <li key={check.id} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-5 py-4 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
                  <div className="col-span-2 md:col-span-1">
                    <p className="font-semibold">{periodLabel(check.period_text)}</p>
                    <p className="text-[13px] text-muted md:hidden">Checked {formatTime(check.created)}</p>
                  </div>
                  <p className="hidden text-sm text-muted md:block">{formatTime(check.created)}</p>
                  <p className={cx("figures text-sm font-semibold md:text-right", check.total_at_risk > 0 ? "text-risk" : "text-safe")}>
                    <span className="mr-1 font-normal text-muted md:hidden">At risk</span>
                    {rupees(check.total_at_risk)}
                  </p>
                  <p className={cx("figures text-right text-sm font-semibold", check.recovered > 0 ? "text-safe" : "text-muted")}>
                    <span className="mr-1 font-normal text-muted md:hidden">Recovered</span>
                    {check.recovered > 0 ? rupees(check.recovered) : "–"}
                  </p>
                  <div className="col-span-2 flex items-center gap-2 md:col-span-1 md:w-[220px] md:justify-end">
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/checks/${check.id}`)}>
                      Open
                    </Button>
                    <a className={buttonClass("secondary", "sm")} href={`/api/checks/${check.id}/report`} download>
                      <Download className="size-4" /> Excel
                    </a>
                    <button
                      type="button"
                      onClick={() => removeCheck(check)}
                      className="grid size-9 place-items-center rounded-lg text-muted hover:bg-risk-soft hover:text-risk"
                      title="Delete this check"
                      aria-label={`Delete the check for ${periodLabel(check.period_text)}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-risk/30 px-6 py-5">
        <div>
          <p className="font-semibold">Remove this {isCA ? "client" : "business"}</p>
          <p className="text-sm text-muted">Deletes its saved bills and every check. This cannot be undone.</p>
        </div>
        <Button variant="danger" size="sm" onClick={removeBusiness}>
          <Trash2 className="size-4" /> Remove
        </Button>
      </div>
    </div>
  );
}
