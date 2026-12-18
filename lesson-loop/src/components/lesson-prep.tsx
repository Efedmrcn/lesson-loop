"use client";

import { useRef, useState } from "react";
import { BookOpen, Check, Copy, Image as ImageIcon, Loader2, Printer, RefreshCw, Sparkles, Undo2 } from "lucide-react";
import type { Lesson, LessonInput, Slide } from "@/lib/lesson";
import { CurriculumNote, CurriculumPicker } from "./curriculum-picker";
import { LessonPrint, themes } from "./lesson-print";
import { themeIds } from "@/lib/lesson";
import { EmptyState, ErrorState, LoadingState } from "./states";

const grades = ["Kindergarten", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];
const samples: LessonInput[] = [
  { topic: "Photosynthesis", subject: "Science", grade: "Grade 6", minutes: 40, language: "English" },
  { topic: "Adding fractions with unlike denominators", subject: "Math", grade: "Grade 5", minutes: 40, language: "English" },
  { topic: "Kurtuluş Savaşı", subject: "Tarih", grade: "Grade 8", minutes: 40, language: "Turkish" },
];

async function call(body: unknown) {
  let res: Response;
  try {
    res = await fetch("/api/lesson", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("We couldn't connect. Check your internet connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? "This took too long or failed. Please try again.");
  return data;
}

function toText(l: Lesson) {
  return [
    l.title,
    "\nLearning objectives", ...l.objectives.map((o) => `- ${o}`),
    "\nKey concepts", ...l.keyConcepts.map((c) => `- ${c.term}: ${c.explanation}`),
    ...l.slides.flatMap((s, i) => [`\nSlide ${i + 1}: ${s.title}`, ...s.bullets.map((b) => `- ${b}`), `Visual: ${s.visual}`]),
    "\nDiscussion questions", ...l.questions.map((q, i) => `${i + 1}. ${q}`),
  ].join("\n");
}

const field = "w-full rounded-xl border border-line bg-white px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const edit = "field-sizing-content w-full resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 outline-none hover:border-line focus:border-brand focus:bg-white";
const card = "rounded-2xl border border-line bg-white p-5 print:break-inside-avoid";

function Editable({ value, onChange, label, className = "" }: { value: string; onChange: (v: string) => void; label: string; className?: string }) {
  return <textarea rows={1} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${edit} ${className}`} />;
}

export function LessonPrep() {
  const [form, setForm] = useState<LessonInput>({ topic: "", subject: "", grade: "Grade 6", minutes: 40, language: "English" });
  const [used, setUsed] = useState<LessonInput | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busySlide, setBusySlide] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const lock = useRef(false);
  // Which fields of each slide the teacher has typed in: "title", "visual", "b0", "b1"...
  const [edited, setEdited] = useState<string[][]>([[], [], [], [], []]);
  const [undo, setUndo] = useState<Record<number, { slide: Slide; edited: string[] }>>({});
  const mark = (i: number, key: string) => setEdited((e) => e.map((k, j) => (j === i && !k.includes(key) ? [...k, key] : k)));

  async function run(input: LessonInput) {
    if (lock.current) return;
    if (input.topic.trim().length < 2) return setNotice("Please enter a topic first.");
    lock.current = true;
    setForm(input); setUsed(input); setLoading(true); setError(""); setNotice("");
    try {
      setLesson((await call({ input })).lesson);
      setEdited([[], [], [], [], []]);
      setUndo({});
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }

  async function regen(index: number) {
    if (lock.current || !lesson || !used) return;
    lock.current = true;
    setBusySlide(index); setNotice("");
    try {
      const old = lesson.slides[index];
      const mine = edited[index];
      const bulletIdx = mine.filter((k) => k[0] === "b").map((k) => Number(k.slice(1)));
      const keep = [
        ...(mine.includes("title") ? [old.title] : []),
        ...bulletIdx.map((j) => old.bullets[j]),
        ...(mine.includes("visual") ? [old.visual] : []),
      ];
      const { slide } = (await call({ input: used, regenerate: { index, slides: lesson.slides, keep } })) as { slide: Slide };
      const bullets = [...slide.bullets];
      for (const j of bulletIdx.sort((a, b) => a - b)) {
        while (bullets.length < j) bullets.push("");
        bullets[j] = old.bullets[j];
      }
      const merged = {
        title: mine.includes("title") ? old.title : slide.title,
        visual: mine.includes("visual") ? old.visual : slide.visual,
        bullets,
      };
      setUndo((u) => ({ ...u, [index]: { slide: old, edited: mine } }));
      patchSlide(index, merged);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      lock.current = false;
      setBusySlide(null);
    }
  }

  function revert(i: number) {
    const u = undo[i];
    patchSlide(i, u.slide);
    setEdited((e) => e.map((k, j) => (j === i ? u.edited : k)));
    setUndo((all) => { const rest = { ...all }; delete rest[i]; return rest; });
  }

  const patch = (p: Partial<Lesson>) => setLesson((l) => l && { ...l, ...p });
  const patchSlide = (i: number, p: Partial<Slide>) =>
    setLesson((l) => l && { ...l, slides: l.slides.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const at = <T,>(a: T[], i: number, v: T) => a.map((x, j) => (j === i ? v : x));
  const busy = loading || busySlide !== null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(toText(lesson!));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice("Your browser blocked copying. You can use Print / PDF instead.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 print:p-0">
      <div className="print:hidden">
        <p className="text-sm font-bold text-brand">For teachers</p>
        <h1 className="mt-1 text-3xl font-extrabold">Lesson Prep Assistant</h1>
        <p className="mt-2 text-muted">Tell us what you&apos;re teaching and get a lesson plan you can edit and take to class.</p>
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[20rem_1fr] print:mt-0 print:block">
        <form onSubmit={(e) => { e.preventDefault(); run(form); }} className={`${card} space-y-4 lg:sticky lg:top-4 print:hidden`}>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="lp-topic" className="block text-sm font-bold">Topic</label>
              <CurriculumPicker grade={form.grade} language={form.language}
                onPick={({ grade, subject, topic }) => setForm({ ...form, grade, subject, topic })} />
            </div>
            <input id="lp-topic" className={`${field} mt-1 font-normal`} placeholder="e.g. The water cycle" maxLength={300} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
            <CurriculumNote language={form.language} />
          </div>
          <label className="block text-sm font-bold">Subject <span className="font-normal text-muted">(optional)</span>
            <input className={`${field} mt-1 font-normal`} placeholder="e.g. Science" maxLength={100} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </label>
          <label className="block text-sm font-bold">Grade level
            <select className={`${field} mt-1 font-normal`} value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })}>
              {grades.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold">Length
              <select className={`${field} mt-1 font-normal`} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })}>
                {[20, 40, 60, 80].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </label>
            <label className="block text-sm font-bold">Language
              <select className={`${field} mt-1 font-normal`} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as LessonInput["language"] })}>
                <option value="English">English</option>
                <option value="Turkish">Türkçe</option>
              </select>
            </label>
          </div>
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-2.5 font-bold text-white hover:bg-brand-dark disabled:opacity-60">
            {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
            {loading ? "Writing your lesson…" : "Create lesson plan"}
          </button>
          <div>
            <p className="text-xs font-bold text-muted">Or try an example</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {samples.map((s) => (
                <button type="button" key={s.topic} disabled={busy} onClick={() => run(s)} className="rounded-full border border-line px-3 py-1 text-left text-xs font-semibold hover:border-brand hover:text-brand disabled:opacity-60">
                  {s.topic}
                </button>
              ))}
            </div>
          </div>
        </form>
        <div aria-live="polite">
          {notice && <p role="alert" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 print:hidden">{notice}</p>}
          {loading ? <LoadingState label="Writing your lesson plan. This usually takes 10–30 seconds…" />
          : error ? <ErrorState message={error} onRetry={() => run(form)} />
          : !lesson ? <EmptyState icon={BookOpen} title="Your lesson plan will appear here" text="Enter a topic, or pick an example to see how it works." />
          : (<>
            <LessonPrint lesson={lesson} input={used!} />
            <div className="space-y-4 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <p className="text-sm text-muted">Click any text to edit it. Your edits stay when you regenerate.</p>
                <div className="flex gap-2">
                  <button onClick={copy} className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold hover:border-brand">
                    {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}{copied ? "Copied" : "Copy"}
                  </button>
                  <button onClick={() => window.print()} className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold hover:border-brand">
                    <Printer className="size-4" aria-hidden />Print / PDF
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 px-2">
                <span className="text-xs font-bold text-muted">PDF color</span>
                {themeIds.map((id) => (
                  <button key={id} type="button" title={themes[id].name} aria-label={`${themes[id].name} color`} aria-pressed={lesson.theme === id} onClick={() => patch({ theme: id })}
                    className={`size-7 rounded-full border-2 border-white ring-2 ${lesson.theme === id ? "ring-ink" : "ring-transparent"}`} style={{ background: themes[id].strong }} />
                ))}
              </div>
              <Editable label="Lesson title" value={lesson.title} onChange={(title) => patch({ title })} className="text-2xl font-extrabold" />
              <p className="px-2 text-sm text-muted">{used?.grade} · {used?.minutes} min</p>
              <section className={card}>
                <h2 className="font-extrabold">Learning objectives</h2>
                {lesson.objectives.map((o, i) => <Editable key={i} label={`Objective ${i + 1}`} value={o} onChange={(v) => patch({ objectives: at(lesson.objectives, i, v) })} className="mt-1" />)}
              </section>
              <section className={card}>
                <h2 className="font-extrabold">Key concepts</h2>
                {lesson.keyConcepts.map((c, i) => (
                  <div key={i} className="mt-2">
                    <Editable label={`Concept ${i + 1}`} value={c.term} onChange={(term) => patch({ keyConcepts: at(lesson.keyConcepts, i, { ...c, term }) })} className="font-bold" />
                    <Editable label={`Concept ${i + 1} explanation`} value={c.explanation} onChange={(explanation) => patch({ keyConcepts: at(lesson.keyConcepts, i, { ...c, explanation }) })} className="text-muted" />
                  </div>
                ))}
              </section>
              <h2 className="px-2 pt-2 text-lg font-extrabold">Slides</h2>
              {lesson.slides.map((s, i) => (
                <section key={i} data-slide className={`${card} ${busySlide === i ? "animate-pulse" : ""}`}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">Slide {i + 1}</span>
                    <div className="flex items-center print:hidden">
                    {undo[i] && (
                      <button onClick={() => revert(i)} disabled={busy} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-muted hover:bg-paper disabled:opacity-50">
                        <Undo2 className="size-3.5" aria-hidden />Undo
                      </button>
                    )}
                    <button onClick={() => regen(i)} disabled={busy} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-brand hover:bg-paper disabled:opacity-50 print:hidden">
                      <RefreshCw className={`size-3.5 ${busySlide === i ? "animate-spin" : ""}`} aria-hidden />Regenerate
                    </button>
                    </div>
                  </div>
                  <fieldset disabled={busySlide === i}>
                    <Editable label={`Slide ${i + 1} title`} value={s.title} onChange={(title) => { mark(i, "title"); patchSlide(i, { title }); }} className="mt-2 text-lg font-bold" />
                    {s.bullets.map((b, j) => (
                      <div key={j} className="flex items-baseline gap-1 pl-2">
                        <span aria-hidden className="text-brand">•</span>
                        <Editable label={`Slide ${i + 1} bullet ${j + 1}`} value={b} onChange={(v) => { mark(i, `b${j}`); patchSlide(i, { bullets: at(s.bullets, j, v) }); }} />
                      </div>
                    ))}
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-paper p-2">
                      <ImageIcon className="mt-1.5 size-4 shrink-0 text-brand" aria-label="Visual suggestion" />
                      <Editable label={`Slide ${i + 1} visual suggestion`} value={s.visual} onChange={(visual) => { mark(i, "visual"); patchSlide(i, { visual }); }} className="text-sm" />
                    </div>
                  </fieldset>
                </section>
              ))}
              <section className={card}>
                <h2 className="font-extrabold">Discussion questions</h2>
                {lesson.questions.map((q, i) => <Editable key={i} label={`Question ${i + 1}`} value={q} onChange={(v) => patch({ questions: at(lesson.questions, i, v) })} className="mt-1" />)}
              </section>
            </div>
          </>)}
        </div>
      </div>
    </div>
  );
}
