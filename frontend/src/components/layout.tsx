import { type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { homePath, useSession } from "../lib/session";
import { initials } from "../lib/format";
import { ButtonLink, cx } from "./ui";

export function Logo({ light, small }: { light?: boolean; small?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5 font-display font-bold tracking-tight whitespace-nowrap", small ? "text-[15px]" : "text-lg", light ? "text-white" : "text-text")}>
      <span
        className={cx(
          "grid place-items-center rounded-lg font-sans font-semibold",
          small ? "size-6 text-[13px]" : "size-8 text-base",
          light ? "bg-white text-ink" : "bg-ink text-white"
        )}
        aria-hidden
      >
        ₹
      </span>
      GST Credit Finder
    </span>
  );
}

export function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>;
}

export function PublicNav({ dark }: { dark?: boolean }) {
  const { me } = useSession();

  return (
    <header className={cx("relative z-20", dark ? "text-white" : "border-b border-rule bg-white")}>
      <Wrap className="flex h-16 items-center justify-between gap-2">
        <Link to="/" aria-label="GST Credit Finder home">
          <Logo light={dark} />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <a href="/#how" className={cx("hidden rounded-lg px-3 py-2 text-sm font-medium md:block", dark ? "text-white/80 hover:text-white" : "text-muted hover:text-text")}>
            How it works
          </a>
          <a href="/#for-cas" className={cx("hidden rounded-lg px-3 py-2 text-sm font-medium md:block", dark ? "text-white/80 hover:text-white" : "text-muted hover:text-text")}>
            For CAs
          </a>
          {me ? (
            <ButtonLink to={homePath(me)} variant={dark ? "light" : "primary"} size="sm">
              Open dashboard
            </ButtonLink>
          ) : (
            <>
              <Link to="/login" className={cx("rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap", dark ? "text-white/90 hover:text-white" : "text-text hover:text-ink")}>
                Log in
              </Link>
              <ButtonLink to="/signup" variant={dark ? "light" : "primary"} size="sm">
                <span className="sm:hidden">Sign up</span>
                <span className="hidden sm:inline">Create free account</span>
              </ButtonLink>
            </>
          )}
        </nav>
      </Wrap>
    </header>
  );
}

export function AppNav() {
  const { me, isCA, signOut } = useSession();
  const navigate = useNavigate();
  if (!me) return null;

  const onlyShop = !isCA && me.businesses.length === 1;

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-white/90 backdrop-blur">
      <Wrap className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link to={homePath(me)} aria-label="Home">
            <Logo />
          </Link>
          {!onlyShop && (
            <nav className="hidden sm:block">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  cx("rounded-lg px-3 py-2 text-sm font-medium", isActive ? "bg-ink-soft text-ink" : "text-muted hover:text-text")
                }
              >
                {isCA ? "Clients" : "Businesses"}
              </NavLink>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link to="/account" className="flex items-center gap-2.5 rounded-xl py-1 pr-2 pl-1 hover:bg-paper" title="Account settings">
            <span className="grid size-9 place-items-center rounded-full bg-marigold-soft text-sm font-semibold text-[#7a4f00]">{initials(me.user.name)}</span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-sm font-semibold">{me.user.name}</span>
              <span className="block text-xs text-muted">{isCA ? "CA / accountant" : "Shopkeeper"}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate("/");
            }}
            className="grid size-10 place-items-center rounded-xl text-muted hover:bg-paper hover:text-text"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="size-5" />
          </button>
        </div>
      </Wrap>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-rule bg-white">
      <Wrap className="flex flex-col gap-3 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <Logo small />
        <div className="flex items-center gap-5">
          <a href="/privacy" className="hover:text-text">Privacy</a>
          <a href="/terms" className="hover:text-text">Terms</a>
          <span>Not tax advice.</span>
        </div>
      </Wrap>
    </footer>
  );
}

/** A page inside the signed-in app. */
export function AppPage({ children, mobileAction }: { children: ReactNode; mobileAction?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppNav />
      <main className={cx("flex-1 py-8 sm:py-10", Boolean(mobileAction) && "pb-28 sm:pb-10")}>
        <Wrap>{children}</Wrap>
      </main>
      <Footer />
      {mobileAction && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-white/95 p-3 backdrop-blur sm:hidden">{mobileAction}</div>
      )}
    </div>
  );
}
