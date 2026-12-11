import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Briefcase, ChevronRight, Plus, Store } from "lucide-react";
import { api } from "../lib/api";
import { useSession } from "../lib/session";
import { formatTime, greeting, periodLabel, rupees, wholeRupees } from "../lib/format";
import { AppPage } from "../components/layout";
import { Badge, Button, EmptyState, ErrorText, Field, Input, Panel, cx } from "../components/ui";

export default function Dashboard() {
  const { me, isCA, refresh } = useSession();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!me) return null;

  const word = isCA ? "client" : "business";
  const list = me.businesses;
  const checked = list.filter((b) => b.last_check_id);
  const atRisk = checked.reduce((sum, b) => sum + (b.total_at_risk || 0), 0);
  const recovered = checked.reduce((sum, b) => sum + (b.recovered || 0), 0);
  const attention = list.filter((b) => !b.last_check_id || (b.total_at_risk || 0) > 0).length;
  const showForm = adding || list.length === 0;

  return (
    <AppPage>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">
            {greeting()}, {me.user.name.split(" ")[0]}
          </p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{isCA ? "Your clients" : "Your businesses"}</h1>
        </div>
        {list.length > 0 && (
          <Button onClick={() => setAdding(!adding)}>
            <Plus className="size-4" /> Add {word}
          </Button>
        )}
      </div>

      {list.length > 0 && (
        <Panel className="mt-8 grid grid-cols-2 gap-px overflow-hidden !bg-rule lg:grid-cols-4">
          <Stat label="Credit at risk" value={wholeRupees(atRisk)} note="Across latest checks" tone={atRisk > 0 ? "risk" : undefined} />
          <Stat label="Recovered" value={wholeRupees(recovered)} note="Since each check before" tone={recovered > 0 ? "safe" : undefined} />
          <Stat label={isCA ? "Clients" : "Businesses"} value={String(list.length)} note={`${checked.length} checked`} />
          <Stat label="Need attention" value={String(attention)} note="At risk or not checked yet" />
        </Panel>
      )}

      {showForm && <AddBusiness word={word} first={list.length === 0} onCancel={() => setAdding(false)} />}

      {list.length > 0 && (
        <Panel className="mt-6 overflow-hidden">
          <div className="hidden grid-cols-[2fr_1.3fr_1fr_1fr_24px] gap-4 border-b border-rule bg-paper px-6 py-3 text-[13px] font-medium text-muted md:grid">
            <span>{isCA ? "Client" : "Business"}</span>
            <span>Last check</span>
            <span className="text-right">Credit at risk</span>
            <span>Status</span>
            <span />
          </div>
          <ul className="divide-y divide-rule">
            {list.map((b) => (
              <li key={b.id}>
                <Link
                  to={`/business/${b.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-ink-soft/30 sm:px-6 md:grid-cols-[2fr_1.3fr_1fr_1fr_24px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{b.name}</p>
                    <p className="figures truncate text-[13px] text-muted">{b.gstin || "GSTIN not set yet"}</p>
                  </div>
                  <div className="hidden text-sm md:block">
                    {b.last_check_id ? (
                      <>
                        <p>{periodLabel(b.period_text)}</p>
                        <p className="text-[13px] text-muted">Checked {formatTime(b.last_checked)}</p>
                      </>
                    ) : (
                      <p className="text-muted">Not checked yet</p>
                    )}
                  </div>
                  <p className={cx("figures text-right font-semibold", (b.total_at_risk || 0) > 0 ? "text-risk" : "text-muted")}>
                    {b.last_check_id ? rupees(b.total_at_risk) : "–"}
                  </p>
                  <div className="col-span-2 md:col-span-1">
                    {!b.last_check_id ? (
                      <Badge tone="idle">Not checked</Badge>
                    ) : (b.total_at_risk || 0) > 0 ? (
                      <Badge tone="risk">Action needed</Badge>
                    ) : (
                      <Badge tone="safe">All clear</Badge>
                    )}
                  </div>
                  <ChevronRight className="hidden size-5 text-muted md:block" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </AppPage>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "risk" | "safe" }) {
  return (
    <div className="bg-white px-5 py-5 sm:px-6">
      <p className="text-sm text-muted">{label}</p>
      <p className={cx("figures mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl", tone === "risk" && "text-risk", tone === "safe" && "text-safe")}>
        {value}
      </p>
      <p className="mt-0.5 text-[13px] text-muted">{note}</p>
    </div>
  );
}

function AddBusiness({ word, first, onCancel }: { word: string; first: boolean; onCancel: () => void }) {
  const { refresh, isCA } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [gstin, setGstin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api<{ id: number }>("/api/businesses", { method: "POST", json: { name, gstin } });
      await refresh();
      navigate(`/business/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Panel className="mt-6 overflow-hidden">
      {first && (
        <EmptyState icon={isCA ? Briefcase : Store} title={isCA ? "Add your first client" : "Add your business"}>
          {isCA ? "Each client gets their own bills, checks and reports." : "Then add bills or upload your register to run your first check."}
        </EmptyState>
      )}
      <form onSubmit={submit} className={cx("grid gap-4 p-6 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end", first && "border-t border-rule bg-paper/60")}>
        <Field label={isCA ? "Client's business name" : "Business name"} htmlFor="new-business-name">
          <Input id="new-business-name" maxLength={120} required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="GSTIN" optional="optional" htmlFor="new-business-gstin">
          <Input id="new-business-gstin" maxLength={15} autoCapitalize="characters" value={gstin} onChange={(e) => setGstin(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" loading={busy}>
            Add {word}
          </Button>
          {!first && (
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
        {error && (
          <div className="sm:col-span-3">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
      </form>
    </Panel>
  );
}
