import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Info, Loader2, TrendingUp } from "lucide-react";

export function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(" ");
}

/* ---------------------------------------------------------------- buttons */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "whatsapp" | "light";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink-deep shadow-[0_1px_0_rgb(255_255_255/0.15)_inset]",
  secondary: "bg-white text-text ring-1 ring-rule hover:ring-ink/30 hover:bg-ink-soft/40",
  ghost: "text-ink hover:bg-ink-soft",
  danger: "bg-white text-risk ring-1 ring-risk/30 hover:bg-risk-soft",
  whatsapp: "bg-[#1f8f4e] text-white hover:bg-[#187a41]",
  light: "bg-white text-ink hover:bg-ink-soft",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5 rounded-lg",
  md: "h-11 px-5 text-[15px] gap-2 rounded-xl",
  lg: "h-13 px-6 text-base gap-2.5 rounded-xl",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cx(
    "inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors",
    "disabled:opacity-55 disabled:pointer-events-none",
    VARIANTS[variant],
    SIZES[size],
    extra
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, className, children, disabled, type = "button", ...rest },
  ref
) {
  return (
    <button ref={ref} type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

export function ButtonLink({ variant = "primary", size = "md", className, ...rest }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}

/* ----------------------------------------------------------------- fields */

export function Field({
  label,
  hint,
  optional,
  htmlFor,
  children,
  className,
  tone,
}: {
  label: string;
  hint?: ReactNode;
  optional?: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
  tone?: "good" | "bad";
}) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-text">
        {label}
        {optional && <span className="ml-1.5 font-normal text-muted">{optional}</span>}
      </label>
      {children}
      {hint && (
        <span className={cx("text-[13px]", tone === "bad" ? "text-risk" : tone === "good" ? "text-safe" : "text-muted")}>{hint}</span>
      )}
    </div>
  );
}

const controlClass =
  "h-11 w-full rounded-lg bg-white px-3.5 text-[15px] text-text ring-1 ring-rule placeholder:text-muted/60 " +
  "transition-shadow focus:outline-none focus:ring-2 focus:ring-ink";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(controlClass, "read-only:bg-paper", className)} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...rest }, ref) {
  return (
    <select
      ref={ref}
      className={cx(
        controlClass,
        "appearance-none bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%235b6283' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[right_12px_center] bg-no-repeat pr-10",
        className
      )}
      {...rest}
    />
  );
});

export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (value: boolean) => void; label: ReactNode; id: string }) {
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-3 text-sm select-none">
      <span className="relative inline-flex">
        <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-10 rounded-full bg-rule transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-marigold" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
      <span>{label}</span>
    </label>
  );
}

/* ---------------------------------------------------------- feedback bits */

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-risk-soft px-3.5 py-2.5 text-sm text-risk">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

type Tone = "risk" | "safe" | "warn" | "info";

const BANNER_TONES: Record<Tone, { box: string; icon: typeof Info }> = {
  risk: { box: "bg-risk-soft text-[#7d2116] ring-risk/20", icon: AlertTriangle },
  safe: { box: "bg-safe-soft text-[#0b5139] ring-safe/20", icon: TrendingUp },
  warn: { box: "bg-warn-soft text-[#6b3d00] ring-warn/20", icon: AlertTriangle },
  info: { box: "bg-ink-soft text-ink-deep ring-ink/15", icon: Info },
};

export function Banner({ tone, title, items, icon, children }: { tone: Tone; title: ReactNode; items?: ReactNode[]; icon?: typeof Info; children?: ReactNode }) {
  const style = BANNER_TONES[tone];
  const Icon = icon || style.icon;

  return (
    <div className={cx("flex gap-3 rounded-xl px-4 py-3.5 ring-1", style.box)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        {items && items.length > 0 && (
          <ul className="mt-1.5 list-disc space-y-1 pl-4 opacity-90">
            {items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </div>
  );
}

const BADGE_TONES = {
  risk: "bg-risk-soft text-risk",
  safe: "bg-safe-soft text-safe",
  warn: "bg-warn-soft text-warn",
  info: "bg-ink-soft text-ink",
  idle: "bg-paper text-muted ring-1 ring-rule",
};

export function Badge({ tone, children }: { tone: keyof typeof BADGE_TONES; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium whitespace-nowrap", BADGE_TONES[tone])}>
      {children}
    </span>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx("rounded-2xl bg-white shadow-panel ring-1 ring-rule/70", className)}>{children}</section>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx("animate-spin text-ink", className)} aria-label="Loading" />;
}

export function EmptyState({ icon: Icon = CheckCircle2, title, children }: { icon?: typeof Info; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="mb-1 grid size-12 place-items-center rounded-2xl bg-ink-soft text-ink">
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner className="size-7" />
    </div>
  );
}
