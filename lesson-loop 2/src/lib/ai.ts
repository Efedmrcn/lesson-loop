import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import type { z } from "zod";

// Tried in order: if a model is busy or out of free quota, the next one is used.
const MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

export class UserError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function generate<T>(schema: z.ZodType<T>, system: string, prompt: string): Promise<T> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("GOOGLE_GENERATIVE_AI_API_KEY is not set");
    throw new UserError("The AI service isn't set up yet. Please try again later.", 503);
  }
  const deadline = Date.now() + 55_000;
  let rateLimited = false;
  for (const id of MODELS) {
    const left = deadline - Date.now();
    if (left < 3000) break;
    try {
      const { output } = await generateText({
        model: google(id),
        output: Output.object({ schema }),
        system,
        prompt,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(Math.min(left, 28_000)),
      });
      return output as T;
    } catch (e) {
      console.error(`[ai] ${id} failed:`, e);
      if ((e as { statusCode?: number }).statusCode === 429) rateLimited = true;
    }
  }
  throw rateLimited
    ? new UserError("A lot of people are using this right now. Please wait a minute and try again.", 429)
    : new UserError("The AI didn't respond properly this time. Please try again.", 502);
}

// Basic per-IP limit. In memory, so it resets with the server instance.
const hits = new Map<string, number[]>();
export function checkRate(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) throw new UserError("That's a lot of requests. Please wait a minute and try again.", 429);
  hits.set(ip, [...recent, now]);
}
