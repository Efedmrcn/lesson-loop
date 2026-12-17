import { z } from "zod";

export const themeIds = ["science", "math", "history", "language", "arts", "general"] as const;
export type ThemeId = (typeof themeIds)[number];

export const slideSchema = z.object({
  title: z.string(),
  bullets: z.array(z.string()).min(1).max(10),
  visual: z.string(),
});

export const lessonSchema = z.object({
  title: z.string(),
  theme: z.enum(themeIds).catch("general"),
  objectives: z.array(z.string()).min(1).max(10),
  keyConcepts: z.array(z.object({ term: z.string(), explanation: z.string() })).min(1).max(12),
  slides: z.array(slideSchema).length(5),
  questions: z.array(z.string()).min(1).max(6),
});

export const inputSchema = z.object({
  topic: z.string().trim().min(2).max(300),
  subject: z.string().trim().max(100),
  grade: z.string().min(1).max(40),
  minutes: z.number().int().min(10).max(240),
  language: z.enum(["English", "Turkish"]),
});

export type Lesson = z.infer<typeof lessonSchema>;
export type Slide = z.infer<typeof slideSchema>;
export type LessonInput = z.infer<typeof inputSchema>;
