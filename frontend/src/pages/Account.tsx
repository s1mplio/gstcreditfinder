import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { api, type Me } from "../lib/api";
import { useSession } from "../lib/session";
import { AppPage } from "../components/layout";
import { Button, Panel, Toggle } from "../components/ui";
import { useConfirm, useToast } from "../components/feedback";

export default function Account() {
  const { me, isCA, signedIn, signOut } = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const [notify, setNotify] = useState(me?.user.notify ?? true);

  if (!me) return null;

  async function changeNotify(value: boolean) {
    setNotify(value);
    try {
      signedIn(await api<Me>("/api/me/settings", { method: "PUT", json: { notify: value } }));
      toast(value ? "Monthly reminders turned on" : "Monthly reminders turned off");
    } catch (err) {
      setNotify(!value);
      toast((err as Error).message, "error");
    }
  }

  async function deleteAccount() {
    const ok = await confirm({
      title: "Delete your account?",
      body: `This deletes your account, every ${isCA ? "client" : "business"}, all saved bills and every check. It cannot be undone.`,
      confirmLabel: "Delete account",
      danger: true,
    });
    if (!ok) return;

    try {
      await api("/api/me", { method: "DELETE" });
      await signOut();
      navigate("/");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <AppPage>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold">Account settings</h1>
        <p className="mt-1 text-muted">
          Logged in as <span className="font-medium text-text">{me.user.login}</span>, {isCA ? "CA / accountant" : "shopkeeper"}
        </p>

        <Panel className="mt-8 p-6">
          <h2 className="text-lg font-semibold">Reminders</h2>
          <p className="mt-1 text-sm text-muted">GSTR-2B for a month is ready around the 14th of the next month.</p>
          <div className="mt-4">
            <Toggle id="notify" checked={notify} onChange={changeNotify} label="Remind me each month when GSTR-2B is ready" />
          </div>
        </Panel>

        <Panel className="mt-6 p-6 ring-risk/20">
          <h2 className="text-lg font-semibold">Delete account</h2>
          <p className="mt-1 text-sm text-muted">Removes your account and everything saved in it.</p>
          <Button variant="danger" className="mt-4" onClick={deleteAccount}>
            <Trash2 className="size-4" /> Delete my account and all saved data
          </Button>
        </Panel>
      </div>
    </AppPage>
  );
}
