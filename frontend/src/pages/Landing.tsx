import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Briefcase, Check, FileSpreadsheet, FileJson, Lock, MessageCircle, Store } from "lucide-react";
import ReconcileDemo from "../components/ReconcileDemo";
import { Footer, PublicNav, Wrap } from "../components/layout";
import { ButtonLink } from "../components/ui";
import { homePath, useSession } from "../lib/session";

const STEPS = [
  {
    icon: FileSpreadsheet,
    title: "Add your purchase bills",
    body: "Upload the Excel or CSV from Tally, Busy or your own sheet, or type bills into the app as they arrive.",
  },
  {
    icon: FileJson,
    title: "Add GSTR-2B from the GST portal",
    body: "Download the JSON for the month. Add the next months too, so suppliers who filed late are found.",
  },
  {
    icon: MessageCircle,
    title: "Chase the suppliers who cost you",
    body: "Every gap gets a rupee value and a claim deadline, and every supplier gets a message ready for WhatsApp.",
  },
];

// What the check catches, in the shopkeeper's words.
const PROBLEMS = [
  ["Supplier hasn't filed", "The bill isn't in GSTR-2B at all, so none of its GST can be claimed.", "Full GST on the bill"],
  ["Filed a different amount", "The supplier reported less than your bill shows.", "The difference"],
  ["Wrong tax type", "Filed as IGST when the bill says CGST + SGST, or the other way round.", "Full GST on the bill"],
  ["Credit blocked", "GSTR-2B marks the credit as not available.", "Full GST on the bill"],
  ["GSTIN typed wrong", "Caught from the GSTIN's own check digit, before it costs you.", "Full GST on the bill"],
  ["Same bill entered twice", "Claiming it twice would bring a notice. You'll see it once.", "Claim it once"],
];

export default function Landing() {
  const { me } = useSession();
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
  }, [hash]);

  const primary = me ? (
    <ButtonLink to={homePath(me)} variant="light" size="lg">Open your dashboard</ButtonLink>
  ) : (
    <ButtonLink to="/signup" variant="light" size="lg">Create free account</ButtonLink>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <div className="ledger-lines relative bg-ink-deep text-white">
        <div className="pointer-events-none absolute inset-y-0 left-[8%] hidden w-px bg-risk/50 lg:block" aria-hidden />
        <div className="pointer-events-none absolute inset-y-0 left-[calc(8%+4px)] hidden w-px bg-risk/50 lg:block" aria-hidden />
        <PublicNav dark />

        <Wrap className="grid items-center gap-12 pt-10 pb-20 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pt-16 lg:pb-28">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-white/85">
              <span className="size-1.5 rounded-full bg-marigold" aria-hidden />
              For shopkeepers and Chartered Accountants
            </p>
            <h1 className="text-[2.6rem] leading-[1.04] font-bold sm:text-6xl lg:text-[4.1rem]">
              Find the GST credit you're losing, and get it back.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              You can only claim GST on a purchase once your supplier reports it. When they file late, file wrong or don't file at
              all, the credit quietly disappears. See exactly how much, and which supplier to call.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {primary}
              <a href="#how" className="inline-flex h-13 items-center rounded-xl px-5 font-medium text-white ring-1 ring-white/25 hover:bg-white/10">
                See how it works
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
              {["No software to install", "Works with Excel or CSV", "Uploaded files are never stored"].map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <Check className="size-4 text-marigold" aria-hidden />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:pl-4">
            <ReconcileDemo />
            <p className="mt-3 text-center text-[13px] text-white/50">Example check with made-up suppliers</p>
          </div>
        </Wrap>
      </div>

      <main className="flex-1">
        <section id="how" className="scroll-mt-4 py-20 sm:py-24">
          <Wrap>
            <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Three steps, about a minute each month</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((step, i) => (
                <li key={step.title} className="relative border-t-2 border-ink pt-6">
                  <span className="absolute -top-[17px] left-0 grid size-8 place-items-center rounded-full bg-ink font-display text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <step.icon className="mb-4 size-7 text-ink" aria-hidden />
                  <h3 className="text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </Wrap>
        </section>

        <section className="border-y border-rule bg-white py-20 sm:py-24">
          <Wrap className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">Every way credit goes missing, checked</h2>
              <p className="mt-4 max-w-md text-muted">
                Matching follows fixed GST rules, not guesswork: the same files always give the same answer, and every result says why.
                Bills that only look alike are flagged for you to confirm, never assumed.
              </p>
              <p className="mt-6 flex items-center gap-2 text-sm text-muted">
                <Lock className="size-4 text-ink" aria-hidden />
                Files are read in memory and never saved. Only results are kept.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl ring-1 ring-rule">
              <table className="w-full text-left text-sm">
                <thead className="bg-paper text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Problem</th>
                    <th scope="col" className="hidden px-5 py-3 font-medium sm:table-cell">What it means</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">Credit at risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {PROBLEMS.map(([problem, meaning, risk]) => (
                    <tr key={problem} className="align-top">
                      <td className="px-5 py-4">
                        <p className="font-semibold">{problem}</p>
                        <p className="mt-1 text-muted sm:hidden">{meaning}</p>
                      </td>
                      <td className="hidden px-5 py-4 text-muted sm:table-cell">{meaning}</td>
                      <td className="px-5 py-4 text-right font-medium whitespace-nowrap text-risk">{risk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Wrap>
        </section>

        <section id="for-cas" className="scroll-mt-4 py-20 sm:py-24">
          <Wrap className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-8 ring-1 ring-rule">
              <Store className="size-8 text-ink" aria-hidden />
              <h3 className="mt-5 text-2xl font-bold">For shopkeepers</h3>
              <p className="mt-2 text-muted">Check your own credit every month without waiting on anyone.</p>
              <ul className="mt-6 space-y-3">
                {["See the money you're losing as one number", "Type bills in as they arrive, no Excel needed", "Message suppliers from your phone and track who fixed it"].map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-safe" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-ink p-8 text-white">
              <Briefcase className="size-8 text-marigold" aria-hidden />
              <h3 className="mt-5 text-2xl font-bold">For CAs and accountants</h3>
              <p className="mt-2 text-white/75">Run GSTR-2B reconciliation for every client from one list.</p>
              <ul className="mt-6 space-y-3">
                {["Every client's credit at risk at a glance", "Uploads for the wrong client are blocked by GSTIN", "A client-ready Excel report every month"].map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-marigold" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Wrap>
        </section>

        <section className="bg-ink-deep py-16 text-white">
          <Wrap className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-bold">Stop losing input tax credit</h2>
              <p className="mt-2 text-white/70">Free to start. Your first check takes about a minute.</p>
            </div>
            {primary}
          </Wrap>
        </section>
      </main>

      <Footer />
    </div>
  );
}
