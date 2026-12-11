import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ClipboardList, FileSearch, History } from "lucide-react";
import { api, type Business, type CheckSummary } from "../lib/api";
import { useSession } from "../lib/session";
import { AppPage } from "../components/layout";
import { Button, PageLoader, cx } from "../components/ui";
import { useToast } from "../components/feedback";
import BillsPane from "../components/BillsPane";
import CheckPane, { CheckRunning } from "../components/CheckPane";
import HistoryPane from "../components/HistoryPane";

type Tab = "bills" | "check" | "history";

const TABS: { id: Tab; label: string; icon: typeof History }[] = [
  { id: "bills", label: "Bills", icon: ClipboardList },
  { id: "check", label: "Run a check", icon: FileSearch },
  { id: "history", label: "Past checks", icon: History },
];

export default function BusinessPage() {
  const { id } = useParams();
  const businessId = Number(id);
  const { me, isCA } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [business, setBusiness] = useState<Business | null>(null);
  const [checks, setChecks] = useState<CheckSummary[]>([]);
  const [running, setRunning] = useState(false);

  // Shopkeepers mostly add bills; CAs mostly run checks.
  const tab = (params.get("tab") as Tab) || (isCA ? "check" : "bills");
  const setTab = (next: Tab) => setParams({ tab: next }, { replace: true });

  const load = useCallback(async () => {
    try {
      const data = await api<{ business: Business; checks: CheckSummary[] }>(`/api/businesses/${businessId}/checks`);
      setBusiness(data.business);
      setChecks(data.checks);
    } catch (err) {
      toast((err as Error).message, "error");
      navigate("/dashboard", { replace: true });
    }
  }, [businessId, navigate, toast]);

  useEffect(() => {
    setBusiness(null);
    load();
  }, [load]);

  if (!business || !me) return <AppPage><PageLoader /></AppPage>;
  if (running) return <AppPage><CheckRunning /></AppPage>;

  const onlyShop = !isCA && me.businesses.length === 1;

  return (
    <AppPage
      mobileAction={
        tab === "check" ? (
          <Button size="lg" className="w-full" type="submit" form="check-form">
            Run check
          </Button>
        ) : undefined
      }
    >
      {!onlyShop && (
        <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-text">
          <ArrowLeft className="size-4" /> {isCA ? "All clients" : "All businesses"}
        </Link>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold break-words sm:text-4xl">{business.name}</h1>
          <p className="figures mt-1.5 text-muted">{business.gstin ? `GSTIN ${business.gstin}` : "GSTIN is filled in from your first GSTR-2B upload"}</p>
        </div>
      </div>

      <div role="tablist" aria-label="Business sections" className="mt-7 flex gap-1 overflow-x-auto border-b border-rule">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cx(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
              tab === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-text"
            )}
          >
            <t.icon className="size-4" aria-hidden />
            {t.label}
            {t.id === "history" && checks.length > 0 && (
              <span className={cx("rounded-full px-1.5 text-xs", tab === t.id ? "bg-ink text-white" : "bg-rule text-muted")}>{checks.length}</span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "bills" && <BillsPane business={business} onRunCheck={() => setTab("check")} />}
        {tab === "check" && <CheckPane business={business} onRunning={setRunning} />}
        {tab === "history" && <HistoryPane business={business} checks={checks} reload={load} />}
      </div>
    </AppPage>
  );
}
