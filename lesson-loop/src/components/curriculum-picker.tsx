"use client";

import { useState } from "react";
import { BookMarked, Info, X } from "lucide-react";
import {
  CURRICULUM_GRADES,
  CURRICULUM_SUBJECTS,
  curriculumUnits,
  isCurriculumGrade,
  type CurriculumGrade,
  type CurriculumSubject,
} from "@/lib/curriculum";

const SHORT_NOTE = { English: "Covers Matematik & Türkçe only, grades 5–8.", Turkish: "Sadece Matematik ve Türkçe için, 5–8. sınıflar." };

export function CurriculumNote({ language }: { language: "English" | "Turkish" }) {
  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
      <Info className="size-3.5 shrink-0" aria-hidden />
      {SHORT_NOTE[language]}
    </p>
  );
}

const t = {
  English: {
    button: "Browse MEB curriculum",
    title: "Turkish curriculum (MEB)",
    note: "A sample of official topics for middle school (grades 5–8). Everything else still takes any topic you type.",
    grade: "Grade", subject: "Subject", pick: "Use this topic", close: "Close",
  },
  Turkish: {
    button: "MEB müfredatından seç",
    title: "Türkiye müfredatı (MEB)",
    note: "Ortaokul (5–8. sınıf) için resmi konulardan bir örnek. Diğer her şey için istediğin konuyu yazmaya devam edebilirsin.",
    grade: "Sınıf", subject: "Ders", pick: "Bu konuyu kullan", close: "Kapat",
  },
};

const gradeNumber = (g: CurriculumGrade) => g.replace("Grade ", "");

export function CurriculumPicker({
  grade,
  language,
  onPick,
}: {
  grade: string;
  language: "English" | "Turkish";
  onPick: (p: { grade: CurriculumGrade; subject: CurriculumSubject; topic: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [g, setG] = useState<CurriculumGrade>(isCurriculumGrade(grade) ? grade : "Grade 5");
  const [subject, setSubject] = useState<CurriculumSubject>("Matematik");
  const c = t[language];

  return (
    <>
      <button type="button" onClick={() => { setG(isCurriculumGrade(grade) ? grade : "Grade 5"); setOpen(true); }}
        className="flex items-center gap-1.5 text-xs font-bold text-brand hover:underline">
        <BookMarked className="size-3.5" aria-hidden />{c.button}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={c.title} className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{c.title}</h2>
                <p className="mt-1 text-xs text-muted">{c.note}</p>
              </div>
              <button type="button" aria-label={c.close} onClick={() => setOpen(false)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-paper">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-4">
              <fieldset>
                <legend className="text-xs font-bold text-muted">{c.grade}</legend>
                <div className="mt-1 flex gap-1">
                  {CURRICULUM_GRADES.map((cg) => (
                    <button key={cg} type="button" aria-pressed={g === cg} onClick={() => setG(cg)}
                      className={`size-9 rounded-full text-sm font-bold ${g === cg ? "bg-brand text-white" : "bg-paper hover:bg-line"}`}>
                      {gradeNumber(cg)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-xs font-bold text-muted">{c.subject}</legend>
                <div className="mt-1 flex gap-1">
                  {CURRICULUM_SUBJECTS.map((s) => (
                    <button key={s} type="button" aria-pressed={subject === s} onClick={() => setSubject(s)}
                      className={`rounded-full px-3 py-1.5 text-sm font-bold ${subject === s ? "bg-brand text-white" : "bg-paper hover:bg-line"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
            <ul className="mt-4 space-y-1.5">
              {curriculumUnits(subject, g).map((u) => (
                <li key={u.tr}>
                  <button type="button" onClick={() => { onPick({ grade: g, subject, topic: u.tr }); setOpen(false); }}
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-left hover:border-brand hover:bg-paper">
                    <span className="block font-bold">{u.tr}</span>
                    <span className="block text-xs text-muted">{u.en}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
