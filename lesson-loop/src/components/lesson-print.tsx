import type { Lesson, LessonInput, ThemeId } from "@/lib/lesson";

export const themes: Record<ThemeId, { name: string; strong: string; soft: string; emoji: string }> = {
  science: { name: "Science", strong: "#1f7a4d", soft: "#e6f3e9", emoji: "🌱" },
  math: { name: "Math", strong: "#2457a6", soft: "#e5eefb", emoji: "📐" },
  history: { name: "History", strong: "#9a4f1c", soft: "#f8ecdc", emoji: "🏛️" },
  language: { name: "Language", strong: "#6b3fa0", soft: "#f0e9f9", emoji: "📚" },
  arts: { name: "Arts", strong: "#b0386b", soft: "#fbe8f0", emoji: "🎨" },
  general: { name: "General", strong: "#0f6e78", soft: "#e2f1f2", emoji: "✏️" },
};

const labels = {
  English: { min: "min", objectives: "Learning objectives", concepts: "Key concepts", slide: "Slide", visual: "Visual idea", questions: "Discussion questions" },
  Turkish: { min: "dk", objectives: "Kazanımlar", concepts: "Temel kavramlar", slide: "Slayt", visual: "Görsel önerisi", questions: "Tartışma soruları" },
};

/** Print-only version of the lesson: what the teacher gets from Print / PDF. */
export function LessonPrint({ lesson, input }: { lesson: Lesson; input: LessonInput }) {
  const t = themes[lesson.theme];
  const L = labels[input.language];
  const card = "break-inside-avoid rounded-2xl bg-white p-5 shadow-sm";
  const h = "mb-2 text-sm font-extrabold uppercase tracking-wider";
  return (
    <div className="lesson-print hidden text-[12.5px] leading-snug print:block" lang={input.language === "Turkish" ? "tr" : "en"}>
      <style>{`@media print {
        @page { size: A4; margin: 12mm; }
        html, body { background: ${t.soft} !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body { display: block !important; min-height: 0 !important; }
      }`}</style>
      <div className="rounded-3xl p-7 text-white" style={{ background: t.strong }}>
        <div className="text-4xl">{t.emoji}</div>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight">{lesson.title}</h1>
        <p className="mt-2 text-sm font-semibold opacity-90">
          {[input.subject, input.language === "Turkish" ? input.grade.replace(/^Grade (\d+)$/, "$1. sınıf").replace("Kindergarten", "Anaokulu") : input.grade, `${input.minutes} ${L.min}`].filter(Boolean).join("  ·  ")}
        </p>
      </div>
      <div className="mt-4 space-y-3">
        <section className={card}>
          <h2 className={h} style={{ color: t.strong }}>{L.objectives}</h2>
          <ul className="space-y-1">{lesson.objectives.map((o, i) => <li key={i} className="flex gap-2"><span style={{ color: t.strong }}>✓</span>{o}</li>)}</ul>
        </section>
        <section className={card}>
          <h2 className={h} style={{ color: t.strong }}>{L.concepts}</h2>
          <dl className="grid grid-cols-2 gap-2">
            {lesson.keyConcepts.map((c, i) => (
              <div key={i} className="rounded-xl p-2.5" style={{ background: t.soft }}>
                <dt className="font-extrabold">{c.term}</dt><dd>{c.explanation}</dd>
              </div>
            ))}
          </dl>
        </section>
        {lesson.slides.map((s, i) => (
          <section key={i} className={card} style={{ borderLeft: `6px solid ${t.strong}` }}>
            <p className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: t.strong }}>{L.slide} {i + 1}</p>
            <h3 className="mt-0.5 text-lg font-extrabold">{s.title}</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">{s.bullets.filter(Boolean).map((b, j) => <li key={j}>{b}</li>)}</ul>
            <p className="mt-2.5 rounded-xl p-2.5" style={{ background: t.soft }}><b style={{ color: t.strong }}>{L.visual}: </b>{s.visual}</p>
          </section>
        ))}
        <section className="break-inside-avoid rounded-2xl p-5 text-white" style={{ background: t.strong }}>
          <h2 className={h}>{L.questions}</h2>
          <ol className="list-decimal space-y-1.5 pl-5">{lesson.questions.map((q, i) => <li key={i}>{q}</li>)}</ol>
        </section>
      </div>
    </div>
  );
}
