import { z } from "zod";

export const CRITERIA = [
  { id: "argument", label: { English: "Argument & Ideas", Turkish: "Tez ve Fikirler" } },
  { id: "structure", label: { English: "Structure & Organization", Turkish: "Yapı ve Düzen" } },
  { id: "clarity", label: { English: "Clarity & Style", Turkish: "Açıklık ve Üslup" } },
  { id: "mechanics", label: { English: "Language & Mechanics", Turkish: "Dil Bilgisi ve Yazım" } },
] as const;
export type CriterionId = (typeof CRITERIA)[number]["id"];

export const LEVELS = {
  English: ["Beginning", "Developing", "Proficient", "Advanced"],
  Turkish: ["Başlangıç", "Gelişmekte", "Yeterli", "İleri"],
};

export const criterionSchema = z.object({
  score: z.number().int().min(1).max(4),
  comment: z.string().min(1).max(400),
});

export const essaySchema = z.object({
  argument: criterionSchema,
  structure: criterionSchema,
  clarity: criterionSchema,
  mechanics: criterionSchema,
  inlineComments: z
    .array(
      z.object({
        // Copied verbatim from the essay; comments whose quote can't be found in the text are dropped before display.
        quote: z.string().min(6).max(300),
        kind: z.enum(["strength", "issue"]),
        note: z.string().min(1).max(300),
      }),
    )
    .min(3)
    .max(12),
  summary: z.string().min(1).max(900),
});
export type EssayFeedback = z.infer<typeof essaySchema>;

export const essayInputSchema = z.object({
  essay: z.string().trim().min(50).max(8000),
  prompt: z.string().trim().max(500),
  grade: z.string().max(40),
  language: z.enum(["English", "Turkish"]),
});
export type EssayInput = z.infer<typeof essayInputSchema>;

export function overallScore(f: Pick<EssayFeedback, CriterionId>) {
  const avg = (f.argument.score + f.structure.score + f.clarity.score + f.mechanics.score) / 4;
  return Math.round(avg * 10) / 10;
}
