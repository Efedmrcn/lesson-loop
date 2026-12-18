"use client";

import { useRef, useState } from "react";
import { Check, Copy, PencilLine, Printer, ShieldAlert, Sparkles } from "lucide-react";
import { CRITERIA, LEVELS, overallScore, type EssayFeedback, type EssayInput } from "@/lib/essay";
import { essaySamples, essaySamplesTurkish } from "@/lib/essay-samples";
import { matchQuotes } from "@/lib/match-quotes";
import { EmptyState, ErrorState, LoadingState } from "./states";

const field = "w-full rounded-xl border border-line bg-white px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const grades = ["Kindergarten", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];
const card = "rounded-2xl border border-line bg-white p-5 print:break-inside-avoid";

async function call(body: EssayInput) {
  let res: Response;
  try {
    res = await fetch("/api/essay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("We couldn't connect. Check your internet connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? "This took too long or failed. Please try again.");
  return data.feedback as EssayFeedback;
}

export function EssayGrader() {
  const [form, setForm] = useState<EssayInput>({ essay: "", prompt: "", grade: "Grade 8", language: "English" });
  const [feedback, setFeedback] = useState<EssayFeedback | null>(null);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const lock = useRef(false);

  async function run(input: EssayInput) {
    if (lock.current) return;
    if (input.essay.trim().split(/\s+/).length < 10) return setError("Please paste a full essay, not just a sentence or two.");
    lock.current = true;
    setForm(input); setLoading(true); setError(""); setFeedback(null);
    try {
      const f = await call(input);
      setFeedback(f);
      setSummary(f.summary);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Your browser blocked copying. You can select and copy the text by hand.");
    }
  }

  const { segments, matched, droppedCount } = feedback ? matchQuotes(form.essay, feedback.inlineComments) : { segments: [], matched: [], droppedCount: 0 };
  const levels = LEVELS[form.language];
  const overall = feedback ? overallScore(feedback) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 print:p-0">
      <div className="print:hidden">
        <p className="text-sm font-bold text-brand">For teachers</p>
        <h1 className="mt-1 text-3xl font-extrabold">Essay Grader</h1>
        <p className="mt-2 text-muted">Paste a student essay and get rubric scores, comments tied to real sentences, and a summary you can share.</p>
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[22rem_1fr] print:mt-0 print:block">
        <form onSubmit={(e) => { e.preventDefault(); run(form); }} className={`${card} space-y-4 lg:sticky lg:top-4 print:hidden`}>
          <label className="block text-sm font-bold">Essay
            <textarea className={`${field} mt-1 h-48 resize-y font-normal`} placeholder="Paste the student's essay here…" maxLength={8000}
              value={form.essay} onChange={(e) => setForm({ ...form, essay: e.target.value })} />
            <span className="mt-1 block text-right text-xs text-muted">{form.essay.length}/8000</span>
          </label>
          <label className="block text-sm font-bold">Assignment prompt <span className="font-normal text-muted">(optional)</span>
            <input className={`${field} mt-1 font-normal`} placeholder="e.g. Should phones be allowed in school?" maxLength={500} value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold">Grade level
              <select className={`${field} mt-1 font-normal`} value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })}>
                {grades.map((g) => <option key={g}>{g}</option>)}
              </select>
            </label>
            <label className="block text-sm font-bold">Language
              <select className={`${field} mt-1 font-normal`} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as EssayInput["language"] })}>
                <option value="English">English</option>
                <option value="Turkish">Türkçe</option>
              </select>
            </label>
          </div>
          <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-2.5 font-bold text-white hover:bg-brand-dark disabled:opacity-60">
            <Sparkles className="size-4" aria-hidden />{loading ? "Grading…" : "Grade essay"}
          </button>
          <div>
            <p className="text-xs font-bold text-muted">
              {form.language === "Turkish" ? "Veya bir örnek deneyin" : "Or try a sample"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(form.language === "Turkish" ? essaySamplesTurkish : essaySamples).map((s) => (
                <button type="button" key={s.label} disabled={loading} onClick={() => run(s)} className="rounded-full border border-line px-3 py-1 text-left text-xs font-semibold hover:border-brand hover:text-brand disabled:opacity-60">
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </form>
        <div aria-live="polite">
          {loading ? <LoadingState label="Reading the essay and scoring it. This usually takes 10–30 seconds…" />
          : error ? <ErrorState message={error} onRetry={() => (form.essay ? run(form) : undefined)} />
          : !feedback ? <EmptyState icon={PencilLine} title="Feedback will appear here" text="Paste an essay, or try a sample to see how it works." />
          : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <h2 className="text-xl font-extrabold">Results</h2>
                <button onClick={() => window.print()} className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold hover:border-brand">
                  <Printer className="size-4" aria-hidden />Print / PDF
                </button>
              </div>
              <section className={`${card} flex flex-wrap items-center gap-6`}>
                <div className="text-center">
                  <p className="text-4xl font-extrabold text-brand">{overall}<span className="text-lg text-muted">/4</span></p>
                  <p className="text-xs font-bold text-muted">Overall</p>
                </div>
                <div className="grid flex-1 min-w-[16rem] grid-cols-2 gap-3">
                  {CRITERIA.map((c) => {
                    const r = feedback[c.id];
                    return (
                      <div key={c.id}>
                        <p className="flex items-baseline justify-between text-sm font-bold">
                          {c.label[form.language]}<span className="text-muted">{r.score}/4</span>
                        </p>
                        <div className="mt-1 flex gap-1" aria-hidden>
                          {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= r.score ? "bg-brand" : "bg-line"}`} />)}
                        </div>
                        <p className="mt-1 text-xs text-muted">{levels[r.score - 1]} — {r.comment}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className={card}>
                <h3 className="font-extrabold">Essay, with comments</h3>
                <p className="mt-1 text-xs text-muted">
                  <span className="rounded bg-emerald-100 px-1 text-emerald-800">Highlighted green</span> = strength ·{" "}
                  <span className="rounded bg-amber-100 px-1 text-amber-900">Highlighted amber</span> = needs work
                </p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7">
                  {segments.map((s, i) =>
                    s.mark ? (
                      <mark key={i} className={`rounded px-0.5 ${s.mark.kind === "strength" ? "bg-emerald-100" : "bg-amber-100"}`}>
                        {s.text}<sup className="ml-0.5 font-bold not-italic">{s.mark.idx + 1}</sup>
                      </mark>
                    ) : <span key={i}>{s.text}</span>,
                  )}
                </p>
                <ol className="mt-4 space-y-2 border-t border-line pt-3">
                  {matched.map((m) => (
                    <li key={m.idx} className="flex gap-2 text-sm">
                      <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${m.kind === "strength" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{m.idx + 1}</span>
                      <span>{m.note}</span>
                    </li>
                  ))}
                </ol>
                {droppedCount > 0 && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted print:hidden">
                    <ShieldAlert className="size-3.5 shrink-0" aria-hidden />
                    {droppedCount} comment{droppedCount > 1 ? "s" : ""} couldn&apos;t be matched to the exact text and {droppedCount > 1 ? "were" : "was"} left out.
                  </p>
                )}
              </section>

              <section className={card}>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold">Summary to share with the student</h3>
                  <button onClick={copy} className="flex items-center gap-1.5 text-xs font-bold text-brand hover:underline print:hidden">
                    {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}{copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <textarea aria-label="Summary to share with the student" value={summary} onChange={(e) => setSummary(e.target.value)}
                  className="field-sizing-content mt-2 w-full resize-none rounded-lg border border-transparent bg-paper px-2 py-1.5 text-sm outline-none hover:border-line focus:border-brand focus:bg-white print:bg-transparent" />
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
