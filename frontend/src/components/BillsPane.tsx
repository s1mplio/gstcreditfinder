import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ClipboardList, Plus, Search, Trash2 } from "lucide-react";
import { ApiError, api, type BillsPage, type Business } from "../lib/api";
import { fixed, formatDate, gstinProblem, monthName, parseAmount, rupees } from "../lib/format";
import { Banner, Button, EmptyState, ErrorText, Field, Input, Panel, Select, cx } from "./ui";
import { useConfirm, useToast } from "./feedback";

const RATES = ["5", "12", "18", "28"];

const blank = () => ({
  gstin: "",
  name: "",
  number: "",
  date: new Date().toLocaleDateString("en-CA"), // local YYYY-MM-DD
  taxable: "",
  rate: "18",
  place: "intra" as "intra" | "inter",
  igst: "",
  cgst: "",
  sgst: "",
  cess: "",
  total: "",
});

type BillForm = ReturnType<typeof blank>;

const amount = (text: string) => parseAmount(text) || 0;

/** Fill in tax from the rate, and the total unless typed by hand. */
function recalculate(form: BillForm, totalTouched: boolean): BillForm {
  const next = { ...form };
  const taxable = amount(form.taxable);

  if (form.rate !== "") {
    const tax = (taxable * Number(form.rate)) / 100;
    if (form.place === "inter") {
      next.igst = taxable ? fixed(tax) : "";
      next.cgst = next.sgst = "";
    } else {
      next.cgst = next.sgst = taxable ? fixed(tax / 2) : "";
      next.igst = "";
    }
  }

  if (!totalTouched) {
    const total = taxable + amount(next.igst) + amount(next.cgst) + amount(next.sgst) + amount(next.cess);
    next.total = taxable ? fixed(total) : "";
  }

  return next;
}

export default function BillsPane({ business, onRunCheck }: { business: Business; onRunCheck: () => void }) {
  const [data, setData] = useState<BillsPage | null>(null);
  const [open, setOpen] = useState(false);
  const confirm = useConfirm();
  const toast = useToast();

  const load = useCallback(
    async (month = "") => {
      try {
        setData(await api<BillsPage>(`/api/businesses/${business.id}/bills${month ? `?month=${month}` : ""}`));
      } catch {
        /* the page shows its own error if the business is gone */
      }
    },
    [business.id]
  );

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return null;

  const months = Array.from(new Set([data.month, ...data.months.map((m) => m.month)])).sort().reverse();
  const gst = data.bills.reduce((sum, b) => sum + b.gst, 0);
  const value = data.bills.reduce((sum, b) => sum + b.invoice_value, 0);

  async function remove(billId: number, number: string) {
    const ok = await confirm({ title: `Delete bill ${number}?`, body: "It will no longer be included in checks.", confirmLabel: "Delete bill", danger: true });
    if (!ok) return;
    try {
      await api(`/api/businesses/${business.id}/bills/${billId}`, { method: "DELETE" });
      toast(`Bill ${number} deleted`);
      load(data!.month);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <div className="space-y-6">
      {open && (
        <BillEditor
          business={business}
          suppliers={data.suppliers}
          onClose={() => setOpen(false)}
          onSaved={(month) => load(month)}
        />
      )}

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-xl font-semibold">Purchase bills</h2>
            <p className="figures mt-0.5 text-sm text-muted">
              {data.bills.length
                ? `${data.bills.length} ${data.bills.length === 1 ? "bill" : "bills"} in ${monthName(data.month)}, GST ${rupees(gst)}`
                : "Type in each supplier bill as it arrives. No Excel needed."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select aria-label="Month" value={data.month} onChange={(e) => load(e.target.value)} className="h-9 w-auto text-sm">
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthName(m)}
                </option>
              ))}
            </Select>
            {!open && (
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="size-4" /> Add bill
              </Button>
            )}
          </div>
        </div>

        {data.bills.length === 0 ? (
          <EmptyState icon={ClipboardList} title={`No bills saved for ${monthName(data.month)}`}>
            Choose Add bill and type in the details from the supplier's bill. GST is worked out from the rate, and typos are caught before
            saving.
          </EmptyState>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead className="hidden bg-paper text-[13px] text-muted sm:table-header-group">
                <tr>
                  <th scope="col" className="px-6 py-2.5 text-left font-medium">Supplier</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">Invoice</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">GST</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Bill total</th>
                  <th scope="col" className="w-14"><span className="sr-only">Delete</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {data.bills.map((bill) => (
                  <tr key={bill.id} className="align-top sm:align-middle">
                    <td className="px-5 py-3.5 sm:px-6">
                      <p className="font-semibold">{bill.supplier_name || bill.supplier_gstin}</p>
                      <p className="figures text-[13px] text-muted">{bill.supplier_gstin}</p>
                      <p className="figures text-[13px] text-muted sm:hidden">
                        {bill.invoice_number}, {formatDate(bill.invoice_date)}
                      </p>
                    </td>
                    <td className="hidden px-4 py-3.5 sm:table-cell">
                      <p className="figures">{bill.invoice_number}</p>
                      <p className="text-[13px] text-muted">{formatDate(bill.invoice_date)}</p>
                    </td>
                    <td className="figures hidden px-4 py-3.5 text-right sm:table-cell">{rupees(bill.gst)}</td>
                    <td className="figures px-4 py-3.5 text-right font-semibold">
                      {rupees(bill.invoice_value)}
                      <p className="text-[13px] font-normal text-muted sm:hidden">GST {rupees(bill.gst)}</p>
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => remove(bill.id, bill.invoice_number)}
                        className="grid size-9 place-items-center rounded-lg text-muted hover:bg-risk-soft hover:text-risk"
                        aria-label={`Delete bill ${bill.invoice_number}`}
                        title="Delete this bill"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-rule bg-paper/70 font-semibold">
                <tr>
                  <td className="px-5 py-3 sm:px-6">Total</td>
                  <td className="hidden sm:table-cell" />
                  <td className="figures hidden px-4 py-3 text-right sm:table-cell">{rupees(gst)}</td>
                  <td className="figures px-4 py-3 text-right">{rupees(value)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-5 py-4 sm:px-6">
              <p className="text-sm text-muted">Got this month's GSTR-2B? Check these bills against it.</p>
              <Button variant="secondary" size="sm" onClick={onRunCheck}>
                <Search className="size-4" /> Run a check
              </Button>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

function BillEditor({
  business,
  suppliers,
  onClose,
  onSaved,
}: {
  business: Business;
  suppliers: BillsPage["suppliers"];
  onClose: () => void;
  onSaved: (month: string) => void;
}) {
  const [form, setForm] = useState<BillForm>(blank);
  const [totalTouched, setTotalTouched] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const numberRef = useRef<HTMLInputElement>(null);

  const gstin = form.gstin.replace(/\s+/g, "").toUpperCase();
  const gstinIssue = gstin.length >= 15 ? gstinProblem(gstin) : "";
  const gstinOk = gstin.length >= 15 && !gstinIssue;

  // Any edit clears the "please check this bill" warnings.
  const update = (patch: Partial<BillForm>, opts: { recalc?: boolean; touched?: boolean } = {}) => {
    setWarnings([]);
    const touched = opts.touched ?? totalTouched;
    const merged = { ...form, ...patch };
    setForm(opts.recalc ? recalculate(merged, touched) : merged);
  };

  function onGstin(value: string) {
    const clean = value.replace(/\s+/g, "").toUpperCase();
    const patch: Partial<BillForm> = { gstin: value };

    if (clean.length === 15 && !gstinProblem(clean)) {
      const known = suppliers.find((s) => s.supplier_gstin === clean);
      if (known && !form.name) patch.name = known.supplier_name;
      if (business.gstin) patch.place = clean.slice(0, 2) === business.gstin.slice(0, 2) ? "intra" : "inter";
      update(patch, { recalc: true });
      return;
    }
    update(patch);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    const body = {
      supplier_gstin: form.gstin,
      supplier_name: form.name,
      invoice_number: form.number,
      invoice_date: form.date,
      taxable_value: form.taxable,
      igst: form.igst || "0",
      cgst: form.cgst || "0",
      sgst: form.sgst || "0",
      cess: form.cess || "0",
      invoice_value: form.total,
      confirm: warnings.length > 0,
    };

    try {
      const saved = await api<{ bill: { invoice_number: string; invoice_date: string } }>(`/api/businesses/${business.id}/bills`, {
        method: "POST",
        json: body,
      });
      toast(`Saved bill ${saved.bill.invoice_number}`);
      // Ready for the next bill from the same supplier.
      setForm({ ...form, number: "", taxable: "", igst: "", cgst: "", sgst: "", cess: "", total: "" });
      setTotalTouched(false);
      setWarnings([]);
      onSaved(saved.bill.invoice_date.slice(0, 7));
      numberRef.current?.focus();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && Array.isArray(err.data.warnings)) {
        setWarnings(err.data.warnings as string[]);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Add a purchase bill</h2>
            <p className="mt-0.5 text-sm text-muted">Copy the details from the supplier's bill.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Supplier GSTIN"
            htmlFor="bill-gstin"
            hint={gstinIssue || (gstinOk ? "Valid GSTIN" : undefined)}
            tone={gstinIssue ? "bad" : gstinOk ? "good" : undefined}
          >
            <Input
              id="bill-gstin"
              maxLength={15}
              autoCapitalize="characters"
              autoComplete="off"
              list="bill-suppliers"
              placeholder="27AAAAA0000A1Z5"
              required
              autoFocus
              className={cx("figures uppercase", gstinIssue && "ring-risk")}
              value={form.gstin}
              onChange={(e) => onGstin(e.target.value)}
            />
            <datalist id="bill-suppliers">
              {suppliers.map((s) => (
                <option key={s.supplier_gstin} value={s.supplier_gstin}>
                  {s.supplier_name}
                </option>
              ))}
            </datalist>
          </Field>
          <Field label="Supplier name" htmlFor="bill-name">
            <Input id="bill-name" maxLength={120} placeholder="Sharma Traders" value={form.name} onChange={(e) => update({ name: e.target.value })} />
          </Field>
          <Field label="Invoice number" htmlFor="bill-number">
            <Input
              ref={numberRef}
              id="bill-number"
              maxLength={40}
              placeholder="ST/26-27/0982"
              required
              className="figures"
              value={form.number}
              onChange={(e) => update({ number: e.target.value })}
            />
          </Field>
          <Field label="Invoice date" htmlFor="bill-date">
            <Input
              id="bill-date"
              type="date"
              required
              max={new Date().toLocaleDateString("en-CA")}
              value={form.date}
              onChange={(e) => update({ date: e.target.value })}
            />
          </Field>
        </div>

        <div className="rounded-xl bg-paper/70 p-4 ring-1 ring-rule">
          <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr]">
            <Field label="Taxable value" optional="before GST" htmlFor="bill-taxable">
              <Input
                id="bill-taxable"
                inputMode="decimal"
                placeholder="10000"
                required
                className="figures"
                value={form.taxable}
                onChange={(e) => update({ taxable: e.target.value }, { recalc: true })}
              />
            </Field>
            <Field label="GST rate" htmlFor="bill-rate">
              <Select id="bill-rate" value={form.rate} onChange={(e) => update({ rate: e.target.value }, { recalc: true })}>
                {RATES.map((r) => (
                  <option key={r} value={r}>
                    {r}%
                  </option>
                ))}
                <option value="">Other or mixed</option>
              </Select>
            </Field>
            <Field label="Supplier is" htmlFor="bill-place">
              <Select id="bill-place" value={form.place} onChange={(e) => update({ place: e.target.value as BillForm["place"] }, { recalc: true })}>
                <option value="intra">In my state</option>
                <option value="inter">In another state</option>
              </Select>
            </Field>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {form.place === "inter" ? (
              <Field label="IGST" htmlFor="bill-igst" className="col-span-2">
                <Input id="bill-igst" inputMode="decimal" placeholder="0" className="figures" value={form.igst} onChange={(e) => update({ igst: e.target.value, rate: "" }, { recalc: true })} />
              </Field>
            ) : (
              <>
                <Field label="CGST" htmlFor="bill-cgst">
                  <Input id="bill-cgst" inputMode="decimal" placeholder="0" className="figures" value={form.cgst} onChange={(e) => update({ cgst: e.target.value, rate: "" }, { recalc: true })} />
                </Field>
                <Field label="SGST" htmlFor="bill-sgst">
                  <Input id="bill-sgst" inputMode="decimal" placeholder="0" className="figures" value={form.sgst} onChange={(e) => update({ sgst: e.target.value, rate: "" }, { recalc: true })} />
                </Field>
              </>
            )}
            <Field label="Cess" htmlFor="bill-cess">
              <Input id="bill-cess" inputMode="decimal" placeholder="0" className="figures" value={form.cess} onChange={(e) => update({ cess: e.target.value }, { recalc: true })} />
            </Field>
            <Field label="Bill total" htmlFor="bill-total">
              <Input
                id="bill-total"
                inputMode="decimal"
                placeholder="0"
                className="figures font-semibold"
                value={form.total}
                onChange={(e) => {
                  const touched = e.target.value.trim() !== "";
                  setTotalTouched(touched);
                  update({ total: e.target.value }, { touched });
                }}
              />
            </Field>
          </div>
        </div>

        {warnings.length > 0 && <Banner tone="warn" title="Please check this bill" items={warnings} />}
        <ErrorText>{error}</ErrorText>

        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" loading={busy}>
            {warnings.length ? "Save anyway" : "Save bill"}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </form>
    </Panel>
  );
}
