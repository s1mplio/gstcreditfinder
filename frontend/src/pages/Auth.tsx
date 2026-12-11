import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Briefcase, Check, Lock, Store } from "lucide-react";
import { api, type Me, type Role } from "../lib/api";
import { homePath, useSession } from "../lib/session";
import { Logo } from "../components/layout";
import { Button, ErrorText, Field, Input, cx } from "../components/ui";

type Mode = "signup" | "login" | "reset";

export default function Auth({ mode }: { mode: Mode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Home">
            <Logo />
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-text">
            <ArrowLeft className="size-4" /> Home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {mode !== "reset" && (
            <div className="mb-8 grid grid-cols-2 rounded-xl bg-white p-1 ring-1 ring-rule" role="tablist">
              {(["signup", "login"] as const).map((tab) => (
                <Link
                  key={tab}
                  to={`/${tab}`}
                  replace
                  role="tab"
                  aria-selected={mode === tab}
                  className={cx(
                    "rounded-lg py-2 text-center text-sm font-medium transition-colors",
                    mode === tab ? "bg-ink text-white" : "text-muted hover:text-text"
                  )}
                >
                  {tab === "signup" ? "Create account" : "Log in"}
                </Link>
              ))}
            </div>
          )}

          {mode === "signup" && <SignupForm />}
          {mode === "login" && <LoginForm />}
          {mode === "reset" && <ResetForm />}
        </div>
      </div>

      <aside className="ledger-lines relative hidden flex-col justify-center overflow-hidden bg-ink-deep px-14 text-white lg:flex">
        <div className="absolute inset-y-0 left-10 w-px bg-risk/50" aria-hidden />
        <div className="absolute inset-y-0 left-11 w-px bg-risk/50" aria-hidden />
        <div className="max-w-md">
          <p className="font-display text-4xl leading-tight font-bold">Recover the GST credit your suppliers cost you.</p>
          <ul className="mt-8 space-y-4 text-white/80">
            {["Match every bill against GSTR-2B", "Chase suppliers on WhatsApp in one tap", "See what came back each month"].map((item) => (
              <li key={item} className="flex gap-3">
                <Check className="mt-0.5 size-5 shrink-0 text-marigold" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-10 flex items-center gap-2 text-sm text-white/60">
            <Lock className="size-4" aria-hidden /> Uploaded files are read in memory and never stored.
          </p>
        </div>
      </aside>
    </div>
  );
}

function useFinish() {
  const { signedIn } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  return (data: Me) => {
    signedIn(data);
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from !== "/" ? from : homePath(data), { replace: true });
  };
}

function SignupForm() {
  const finish = useFinish();
  const [role, setRole] = useState<Role>("shop");
  const [form, setForm] = useState({ name: "", login: "", password: "", business_name: "", business_gstin: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      finish(await api<Me>("/api/signup", { method: "POST", json: { ...form, role } }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold">Create your free account</h1>
        <p className="mt-1.5 text-muted">Your first check takes about a minute.</p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">I am a</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["shop", Store, "Shopkeeper", "My own business"],
              ["ca", Briefcase, "CA / accountant", "I manage clients"],
            ] as const
          ).map(([value, Icon, title, sub]) => (
            <label
              key={value}
              className={cx(
                "flex cursor-pointer items-start gap-3 rounded-xl bg-white p-3.5 ring-1 transition-shadow has-focus-visible:outline-2 has-focus-visible:outline-marigold",
                role === value ? "ring-2 ring-ink" : "ring-rule hover:ring-ink/30"
              )}
            >
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
              <Icon className={cx("mt-0.5 size-5 shrink-0", role === value ? "text-ink" : "text-muted")} aria-hidden />
              <span className="leading-tight">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="text-[13px] text-muted">{sub}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Your name" htmlFor="signup-name">
        <Input id="signup-name" maxLength={120} autoComplete="name" required value={form.name} onChange={set("name")} />
      </Field>
      <Field label="Mobile number or email" htmlFor="signup-login">
        <Input id="signup-login" autoComplete="username" inputMode="email" required placeholder="98765 43210" value={form.login} onChange={set("login")} />
      </Field>
      <Field label="Password" htmlFor="signup-password">
        <Input id="signup-password" type="password" minLength={8} autoComplete="new-password" required placeholder="At least 8 characters" value={form.password} onChange={set("password")} />
      </Field>

      {role === "shop" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Shop or business name" htmlFor="signup-business">
            <Input id="signup-business" maxLength={120} required placeholder="Shree Ganesh Kirana Stores" value={form.business_name} onChange={set("business_name")} />
          </Field>
          <Field label="GSTIN" optional="optional" htmlFor="signup-gstin">
            <Input id="signup-gstin" maxLength={15} autoCapitalize="characters" placeholder="Filled in from GSTR-2B" value={form.business_gstin} onChange={set("business_gstin")} />
          </Field>
        </div>
      )}

      <ErrorText>{error}</ErrorText>

      <Button type="submit" size="lg" loading={busy} className="w-full">
        Create free account
      </Button>
      <p className="text-center text-[13px] text-muted">
        By creating an account you agree to the{" "}
        <a href="/terms" target="_blank" className="text-ink underline underline-offset-2">Terms</a> and{" "}
        <a href="/privacy" target="_blank" className="text-ink underline underline-offset-2">Privacy Policy</a>.
      </p>
    </form>
  );
}

function LoginForm() {
  const finish = useFinish();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      finish(await api<Me>("/api/login", { method: "POST", json: { login, password } }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="mt-1.5 text-muted">Log in to see your latest checks.</p>
      </div>
      <Field label="Mobile number or email" htmlFor="login-login">
        <Input id="login-login" autoComplete="username" inputMode="email" required value={login} onChange={(e) => setLogin(e.target.value)} />
      </Field>
      <Field label="Password" htmlFor="login-password">
        <Input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Log in
      </Button>
      <Link to="/reset" state={{ login }} className="text-center text-sm font-medium text-ink hover:underline">
        Forgot password?
      </Link>
    </form>
  );
}

function ResetForm() {
  const finish = useFinish();
  const location = useLocation();
  const [login, setLogin] = useState((location.state as { login?: string } | null)?.login || "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!sent) {
        await api("/api/password/forgot", { method: "POST", json: { login } });
        setSent(true);
      } else {
        finish(await api<Me>("/api/password/reset", { method: "POST", json: { login, code, password } }));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold">Reset your password</h1>
        <p className="mt-1.5 text-muted">
          {sent
            ? "If an account exists for this number or email, a 6-digit code is on its way. It expires in 10 minutes."
            : "Enter your mobile number or email and we'll send you a 6-digit code."}
        </p>
      </div>
      <Field label="Mobile number or email" htmlFor="reset-login">
        <Input id="reset-login" autoComplete="username" inputMode="email" required readOnly={sent} value={login} onChange={(e) => setLogin(e.target.value)} />
      </Field>
      {sent && (
        <>
          <Field label="6-digit code" htmlFor="reset-code">
            <Input
              id="reset-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              required
              autoFocus
              className="figures tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
          <Field label="New password" htmlFor="reset-password">
            <Input id="reset-password" type="password" minLength={8} autoComplete="new-password" required placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="lg" loading={busy} className="w-full">
        {sent ? "Set new password" : "Send code"}
      </Button>
      <Link to="/login" className="text-center text-sm font-medium text-ink hover:underline">
        Back to log in
      </Link>
    </form>
  );
}
