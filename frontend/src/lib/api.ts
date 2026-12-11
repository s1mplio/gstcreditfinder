// Talks to the FastAPI backend. Every error comes back as an Error whose
// message is the server's own explanation ("detail"), ready to show.

export type Role = "shop" | "ca";

export interface User {
  id: number;
  name: string;
  login: string;
  role: Role;
  notify: boolean;
}

export interface BusinessSummary {
  id: number;
  name: string;
  gstin: string;
  last_check_id: number | null;
  last_checked: number | null;
  period_text: string | null;
  total_at_risk: number | null;
  recovered: number | null;
  checks: number;
}

export interface Me {
  user: User;
  businesses: BusinessSummary[];
}

export interface Business {
  id: number;
  name: string;
  gstin: string;
}

export interface CheckSummary {
  id: number;
  created: number;
  period_text: string;
  total_at_risk: number;
  claimable: number;
  recovered: number;
}

export interface Result {
  status: string;
  label: string;
  action: string;
  needs_action: boolean;
  supplier_name: string;
  supplier_gstin: string;
  bill_number: string | null;
  gstr2b_number: string | null;
  invoice_date: string;
  bill_taxable: number | null;
  bill_gst: number | null;
  gstr2b_taxable: number | null;
  gstr2b_gst: number | null;
  gstr2b_period: string | null;
  at_risk: number;
  deadline: string | null;
  days_left: number | null;
  notes: string[];
}

export interface StatusCount {
  status: string;
  label: string;
  count: number;
  at_risk: number | null;
  needs_action: boolean;
}

export interface Reminder {
  supplier_gstin: string;
  supplier_name: string;
  invoices: number;
  at_risk: number;
  message: string;
}

export interface ItcPeriod {
  period: string;
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
}

export interface ReminderState {
  status: string;
  updated: number;
}

export interface Check {
  check_id: number;
  business_id: number;
  created: number;
  buyer_name: string;
  buyer_gstin: string;
  period_text: string;
  today: string;
  total_at_risk: number;
  claimable: number;
  counts: StatusCount[];
  urgent: Result[];
  results: Result[];
  reminders: Reminder[];
  register_errors: string[];
  register_warnings: string[];
  skipped: string[];
  itc_2b?: ItcPeriod[];
  recovered?: { amount: number; items: { supplier_name: string; supplier_gstin: string; bill_number: string; amount: number }[] };
  reminder_status?: Record<string, ReminderState>;
}

export interface Bill {
  id: number;
  supplier_gstin: string;
  supplier_name: string;
  invoice_number: string;
  invoice_date: string;
  taxable_value: number;
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
  invoice_value: number;
  gst: number;
}

export interface BillsPage {
  month: string;
  months: { month: string; count: number; gst?: number }[];
  bills: Bill[];
  suppliers: { supplier_gstin: string; supplier_name: string }[];
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

type Options = {
  method?: string;
  json?: unknown;
  body?: FormData;
};

// Called when the server says the session has ended.
let onSignedOut: () => void = () => {};

export function setSignedOutHandler(handler: () => void) {
  onSignedOut = handler;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const init: RequestInit = { method: options.method || "GET", credentials: "same-origin" };

  if (options.json !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(options.json);
  } else if (options.body) {
    init.body = options.body;
  }

  let response: Response;

  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError("Couldn't reach the server. Check your connection and try again.", 0, {});
  }

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (response.status === 401 && !path.startsWith("/api/login") && path !== "/api/me") {
    onSignedOut();
  }

  if (!response.ok) {
    const detail = typeof data.detail === "string" ? data.detail : "Something went wrong. Please check and try again.";
    throw new ApiError(detail, response.status, data);
  }

  return data as T;
}
