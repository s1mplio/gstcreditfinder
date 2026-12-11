import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Download, FileJson, FileSpreadsheet, Lock, Search, X } from "lucide-react";
import { api, type BillsPage, type Business, type Check } from "../lib/api";
import { useSession } from "../lib/session";
import { monthName } from "../lib/format";
import { Button, ErrorText, Panel, buttonClass, cx } from "./ui";

function Dropzone({
  id,
  title,
  optional,
  hint,
  accept,
  multiple,
  files,
  onFiles,
  icon: Icon,
}: {
  id: string;
  title: string;
  optional?: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  files: File[];
  onFiles: (files: File[]) => void;
  icon: typeof FileJson;
}) {
  const [dragging, setDragging] = useState(false);
  const filled = files.length > 0;

  return (
    <div
      className={cx(
        "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-marigold",
        dragging ? "border-ink bg-ink-soft/60" : filled ? "border-safe/50 bg-safe-soft/50" : "border-rule bg-paper/60 hover:border-ink/40"
      )}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => onFiles([...(e.target.files || [])])}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
        aria-label={title}
      />
      <span className={cx("mb-3 grid size-12 place-items-center rounded-2xl", filled ? "bg-safe text-white" : "bg-white text-ink ring-1 ring-rule")}>
        {filled ? <CheckCircle2 className="size-6" /> : <Icon className="size-6" />}
      </span>
      <p className="font-semibold">
        {title}
        {optional && <span className="ml-1.5 text-sm font-normal text-muted">{optional}</span>}
      </p>
      {filled ? (
        <div className="relative z-10 mt-2 flex flex-wrap justify-center gap-1.5">
          {files.map((file) => (
            <span key={file.name} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[13px] ring-1 ring-safe/30">
              {file.name}
            </span>
          ))}
          <button
            type="button"
            onClick={() => onFiles([])}
            className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[13px] text-muted hover:bg-white hover:text-text"
          >
            <X className="size-3.5" /> Clear
          </button>
        </div>
      ) : (
        <p className="mt-1 text-sm text-muted">
          {hint} <span className="text-ink underline underline-offset-2">Choose files</span> or drop them here
        </p>
      )}
    </div>
  );
}

export function CheckRunning() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <div className="relative mb-8 h-16 w-48" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="absolute left-0 h-1.5 rounded-full bg-ink/15"
            style={{ top: i * 18, width: "100%" }}
          />
        ))}
        <span className="absolute inset-y-0 w-10 animate-[scan_1.4s_ease-in-out_infinite_alternate] rounded-md bg-marigold/30" />
      </div>
      <h2 className="text-2xl font-bold">Matching your bills against GSTR-2B</h2>
      <p className="mt-2 text-muted">Checking GSTINs, invoice numbers, amounts and tax type. This usually takes a few seconds.</p>
      <style>{`@keyframes scan { from { left: 0 } to { left: calc(100% - 2.5rem) } }`}</style>
    </div>
  );
}

export default function CheckPane({ business, onRunning }: { business: Business; onRunning: (running: boolean) => void }) {
  const { config, refresh } = useSession();
  const navigate = useNavigate();
  const [register, setRegister] = useState<File[]>([]);
  const [gstr2b, setGstr2b] = useState<File[]>([]);
  const [months, setMonths] = useState<BillsPage["months"]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<BillsPage>(`/api/businesses/${business.id}/bills`)
      .then((data) => {
        setMonths(data.months);
        setChosen(data.months.length ? [data.months[0].month] : []);
      })
      .catch(() => {});
  }, [business.id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!register.length && !chosen.length) {
      setError("Upload a purchase register, or tick a month of bills saved in the app.");
      return;
    }
    if (!gstr2b.length) {
      setError("Add at least one GSTR-2B file.");
      return;
    }

    // The host refuses large requests outright, so say so before sending.
    const totalMb = [...register, ...gstr2b].reduce((sum, f) => sum + f.size, 0) / (1024 * 1024);
    if (totalMb > config.max_upload_mb) {
      setError(
        `These files add up to ${totalMb.toFixed(1)} MB; the limit is ${config.max_upload_mb} MB per check. ` +
          "Upload fewer GSTR-2B months at a time, or use the ZIP from the GST portal."
      );
      return;
    }

    const form = new FormData();
    if (register.length) form.append("register", register[0]);
    gstr2b.forEach((file) => form.append("gstr2b", file));
    form.append("business_id", String(business.id));
    form.append("bill_months", chosen.join(","));

    onRunning(true);
    try {
      const check = await api<Check>("/api/check", { method: "POST", body: form });
      refresh();
      navigate(`/checks/${check.check_id}`);
    } catch (err) {
      onRunning(false);
      setError((err as Error).message);
    }
  }

  return (
    <form id="check-form" onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Panel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">New monthly check</h2>
            <p className="mt-0.5 text-sm text-muted">Match this month's purchase bills against what suppliers filed.</p>
          </div>
          <a href="/api/template" download className={buttonClass("ghost", "sm")}>
            <Download className="size-4" /> Register template
          </a>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Dropzone
            id="register"
            title="Purchase register"
            optional={months.length ? "or use saved bills" : undefined}
            hint="CSV or Excel."
            accept=".csv,.xlsx,.xlsm"
            files={register}
            onFiles={setRegister}
            icon={FileSpreadsheet}
          />
          <Dropzone
            id="gstr2b"
            title="GSTR-2B"
            hint="JSON or ZIP, one or more months."
            accept=".json,.zip"
            multiple
            files={gstr2b}
            onFiles={setGstr2b}
            icon={FileJson}
          />
        </div>

        {months.length > 0 && (
          <fieldset className="mt-5 rounded-xl bg-paper/70 p-4 ring-1 ring-rule">
            <legend className="sr-only">Bills saved in the app</legend>
            <p className="text-sm font-medium">Include bills saved in the app</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {months.map((m) => {
                const on = chosen.includes(m.month);
                return (
                  <label
                    key={m.month}
                    className={cx(
                      "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-marigold",
                      on ? "bg-ink text-white ring-ink" : "bg-white ring-rule hover:ring-ink/30"
                    )}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      onChange={() => setChosen(on ? chosen.filter((x) => x !== m.month) : [...chosen, m.month])}
                    />
                    {monthName(m.month)}
                    <span className={cx("text-[13px]", on ? "text-white/70" : "text-muted")}>{m.count} {m.count === 1 ? "bill" : "bills"}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {error && (
          <div className="mt-5">
            <ErrorText>{error}</ErrorText>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse items-start gap-4 border-t border-rule pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-[13px] text-muted">
            <Lock className="size-4 shrink-0" /> Files aren't stored. Only results are kept, to show next month's recovery.
          </p>
          <Button type="submit" size="lg" className="hidden sm:inline-flex">
            <Search className="size-4" /> Run check
          </Button>
        </div>
      </Panel>

      <aside className="self-start rounded-2xl bg-ink-soft/60 p-5 text-sm ring-1 ring-ink/10 sm:p-6">
        <h3 className="font-display text-base font-semibold">Getting GSTR-2B from the portal</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-4 text-text/85 marker:font-semibold marker:text-ink">
          <li>
            Log in at{" "}
            <a href="https://www.gst.gov.in" target="_blank" rel="noopener" className="text-ink underline underline-offset-2">
              gst.gov.in
            </a>
            .
          </li>
          <li>Open Services, then Returns, then Returns Dashboard.</li>
          <li>Pick the financial year and month, then Search.</li>
          <li>On the GSTR-2B tile, choose Download.</li>
          <li>Choose Download JSON, not PDF or Excel. Large returns come as a ZIP: upload it as it is.</li>
        </ol>
        <p className="mt-4 border-t border-ink/10 pt-4 text-muted">
          GSTR-2B is ready on the 14th of the next month. Add the following months too: a supplier who filed late shows up there.
        </p>
      </aside>
    </form>
  );
}
