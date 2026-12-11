import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setSignedOutHandler, type Me } from "./api";

type Session = {
  me: Me | null;
  ready: boolean;
  isCA: boolean;
  signedIn: (data: Me) => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<Me | null>;
  config: { max_upload_mb: number };
};

const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession outside SessionProvider");
  return session;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState({ max_upload_mb: 15 });

  const refresh = useCallback(async () => {
    try {
      const data = await api<Me>("/api/me");
      setMe(data);
      return data;
    } catch {
      setMe(null);
      return null;
    }
  }, []);

  useEffect(() => {
    setSignedOutHandler(() => setMe(null));
    api<{ max_upload_mb: number }>("/api/config").then(setConfig).catch(() => {});
    refresh().finally(() => setReady(true));
  }, [refresh]);

  const signOut = useCallback(async () => {
    await api("/api/logout", { method: "POST" }).catch(() => {});
    setMe(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{ me, ready, isCA: me?.user.role === "ca", signedIn: setMe, signOut, refresh, config }}
    >
      {children}
    </SessionContext.Provider>
  );
}

/** Where a signed-in user lands: a shopkeeper with one shop goes straight to it. */
export function homePath(me: Me) {
  if (me.user.role !== "ca" && me.businesses.length === 1) return `/business/${me.businesses[0].id}`;
  return "/dashboard";
}
