import { useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { homePath, useSession } from "./lib/session";
import { PageLoader } from "./components/ui";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import BusinessPage from "./pages/Business";
import Results from "./pages/Results";
import Account from "./pages/Account";

/** Signed-in pages: send visitors to log in first. */
function Private({ children }: { children: ReactNode }) {
  const { me, ready } = useSession();
  const location = useLocation();
  if (!ready) return <PageLoader />;
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Log-in and sign-up pages: a signed-in user goes to their dashboard. */
function GuestOnly({ children }: { children: ReactNode }) {
  const { me, ready } = useSession();
  if (!ready) return <PageLoader />;
  if (me) return <Navigate to={homePath(me)} replace />;
  return <>{children}</>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<GuestOnly><Auth mode="signup" /></GuestOnly>} />
        <Route path="/login" element={<GuestOnly><Auth mode="login" /></GuestOnly>} />
        <Route path="/reset" element={<GuestOnly><Auth mode="reset" /></GuestOnly>} />
        <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
        <Route path="/account" element={<Private><Account /></Private>} />
        <Route path="/business/:id" element={<Private><BusinessPage /></Private>} />
        <Route path="/checks/:id" element={<Private><Results /></Private>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
