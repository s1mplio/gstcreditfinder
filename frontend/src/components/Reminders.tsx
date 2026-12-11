import { useState } from "react";
import { Check as CheckIcon, ChevronDown, Copy, MessageCircle } from "lucide-react";
import { api, type Check, type Reminder, type ReminderState } from "../lib/api";
import { formatTime, initials, rupees } from "../lib/format";
import { Select, buttonClass, cx } from "./ui";
import { useToast } from "./feedback";

const STATUS_LABELS: Record<string, string> = {
  pending: "Not sent yet",
  sent: "Message sent",
  replied: "Supplier replied",
  fixed: "Supplier says fixed",
};

const STATUS_TONE: Record<string, string> = {
  pending: "bg-paper text-muted",
  sent: "bg-ink-soft text-ink",
  replied: "bg-marigold-soft text-[#7a4f00]",
  fixed: "bg-safe-soft text-safe",
};

export default function Reminders({ check, onChange }: { check: Check; onChange: (check: Check) => void }) {
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">Suppliers to chase</h2>
      <p className="text-sm text-muted">Send each supplier the ready message, then mark where it stands.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {check.reminders.map((reminder) => (
          <ReminderCard
            key={reminder.supplier_gstin}
            reminder={reminder}
            businessId={check.business_id}
            state={check.reminder_status?.[reminder.supplier_gstin]}
            onSaved={(status) => onChange({ ...check, reminder_status: status })}
          />
        ))}
      </div>
    </section>
  );
}

function ReminderCard({
  reminder,
  businessId,
  state,
  onSaved,
}: {
  reminder: Reminder;
  businessId: number;
  state?: ReminderState;
  onSaved: (status: Record<string, ReminderState>) => void;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);
  const status = state?.status || "pending";

  async function copy() {
    try {
      await navigator.clipboard.writeText(reminder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Couldn't copy. Select the message and copy it by hand.", "error");
    }
  }

  async function setStatus(next: string) {
    try {
      onSaved(
        await api<Record<string, ReminderState>>(`/api/businesses/${businessId}/reminders/${encodeURIComponent(reminder.supplier_gstin)}`, {
          method: "PUT",
          json: { status: next },
        })
      );
      toast(`${reminder.supplier_name}: ${STATUS_LABELS[next].toLowerCase()}`);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <article className="flex flex-col rounded-2xl bg-white shadow-panel ring-1 ring-rule/70">
      <div className="flex items-start gap-3 p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink-soft font-semibold text-ink">{initials(reminder.supplier_name)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{reminder.supplier_name}</p>
          <p className="figures truncate text-[13px] text-muted">
            {reminder.invoices} {reminder.invoices === 1 ? "invoice" : "invoices"}, {reminder.supplier_gstin}
          </p>
        </div>
        <p className="figures font-display text-lg font-bold text-risk">{rupees(reminder.at_risk)}</p>
      </div>

      <div className="px-5">
        <button
          type="button"
          onClick={() => setPreview(!preview)}
          aria-expanded={preview}
          className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline"
        >
          <ChevronDown className={cx("size-4 transition-transform", preview && "rotate-180")} />
          {preview ? "Hide message" : "Read the message"}
        </button>
        {preview && <pre className="mt-2 rounded-xl bg-paper p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-text/85 ring-1 ring-rule">{reminder.message}</pre>}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-rule p-4 pt-4 sm:px-5">
        <a href={`https://wa.me/?text=${encodeURIComponent(reminder.message)}`} target="_blank" rel="noopener" className={buttonClass("whatsapp", "sm")}>
          <MessageCircle className="size-4" /> Send on WhatsApp
        </a>
        <button type="button" onClick={copy} className={buttonClass("secondary", "sm")}>
          {copied ? <CheckIcon className="size-4 text-safe" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <div className="ml-auto flex items-center gap-2">
          <span className={cx("hidden rounded-full px-2 py-0.5 text-xs font-medium sm:inline", STATUS_TONE[status])}>
            {state ? `since ${formatTime(state.updated)}` : "new"}
          </span>
          <Select
            aria-label={`Status for ${reminder.supplier_name}`}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 w-auto text-sm"
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </article>
  );
}
