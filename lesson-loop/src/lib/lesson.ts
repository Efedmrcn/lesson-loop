import { z } from "zod";

export const slideSchema = z.object({
  title: z.string(),
  bullets: z.array(z.string()).min(2).max(6),
  visual: z.string(),
});

export const lessonSchema = z.object({
  title: z.string(),
  objectives: z.array(z.string()).min(2).max(5),
  keyConcepts: z.array(z.object({ term: z.string(), explanation: z.string() })).min(3).max(7),
  slides: z.array(slideSchema).length(5),
  questions: z.array(z.string()).min(2).max(3),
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
