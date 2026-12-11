const rupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

const wholeRupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const rupees = (value: number | null | undefined) => rupeeFormat.format(value || 0);
export const wholeRupees = (value: number | null | undefined) => wholeRupeeFormat.format(value || 0);

/** '2026-09-02' -> '02 Sep 2026' */
export function formatDate(iso: string | null | undefined) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** Unix seconds -> '11 Dec 2026' */
export function formatTime(seconds: number | null | undefined) {
  if (!seconds) return "";
  return new Date(seconds * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** '092026' -> 'September 2026' */
export function periodName(period: string) {
  return new Date(Number(period.slice(2)), Number(period.slice(0, 2)) - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

/** '2026-09' -> 'September 2026' */
export function monthName(month: string) {
  const [year, number] = month.split("-");
  return periodName(`${number}${year}`);
}

/** 'GSTR-2B 09-2026, 10-2026' -> 'Sep 2026 – Oct 2026' style label */
export function periodLabel(periodText: string | null | undefined) {
  if (!periodText) return "";
  const periods = periodText.replace("GSTR-2B ", "").split(",").map((p) => p.trim()).filter(Boolean);
  const names = periods.map((p) => {
    const [mm, yyyy] = p.split("-");
    return new Date(Number(yyyy), Number(mm) - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  });
  if (names.length <= 2) return names.join(" and ");
  return `${names[0]} to ${names[names.length - 1]}`;
}

/** 'Claim by 30 Nov 2027 (354 days left)', or that the date has passed. */
export function deadlineText(deadline: string | null | undefined, daysLeft: number | null | undefined) {
  if (!deadline) return "";
  const days = daysLeft ?? 0;
  if (days < 0) return `Claim deadline ${formatDate(deadline)} passed ${-days} ${days === -1 ? "day" : "days"} ago`;
  if (days === 0) return `Claim deadline is today, ${formatDate(deadline)}`;
  return `Claim by ${formatDate(deadline)} (${days} ${days === 1 ? "day" : "days"} left)`;
}

export function initials(name: string) {
  const words = String(name || "?").trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

export function parseAmount(text: string): number | null {
  const value = Number(String(text).replace(/[₹,\s]/g, "") || 0);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export const fixed = (value: number) => (Math.round(value * 100) / 100).toFixed(2);

const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Same rules as gstin.py: length, format, then the mod-36 check character. */
export function gstinProblem(raw: string): string {
  const gstin = raw.replace(/\s+/g, "").toUpperCase();
  if (gstin.length !== 15) return `A GSTIN has 15 characters (this has ${gstin.length})`;
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$/.test(gstin)) return "This doesn't look like a GSTIN";

  let total = 0;
  for (let i = 0; i < 14; i++) {
    const product = GSTIN_CHARS.indexOf(gstin[i]) * (i % 2 ? 2 : 1);
    total += Math.floor(product / 36) + (product % 36);
  }

  if (gstin[14] !== GSTIN_CHARS[(36 - (total % 36)) % 36]) {
    return "Check digit doesn't match: a character is probably mistyped";
  }

  return "";
}

export function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
