import { google } from "@ai-sdk/google";
import { generateText, Output, streamText, type ModelMessage } from "ai";
import type { z } from "zod";

// Tried in order: if a model is busy or out of free quota, the next one is used.
const MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

export class UserError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function generate<T>(schema: z.ZodType<T>, system: string, prompt: string, isGood: (output: T) => boolean = () => true): Promise<T> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("GOOGLE_GENERATIVE_AI_API_KEY is not set");
    throw new UserError("The AI service isn't set up yet. Please try again later.", 503);
  }
  // Kept well under Vercel's Hobby-plan 60s function limit (the previous 115s/38s-per-model
  // budget assumed a 120s ceiling that a free-tier deployment doesn't actually get: the
  // function was being killed mid-request, which showed up as "takes a minute, then errors".
  const deadline = Date.now() + 50_000;
  let rateLimited = false;
  let lowQuality: T | undefined; // used only if no model does better
  for (const id of MODELS) {
    const left = deadline - Date.now();
    if (left < 2000) break;
    try {
      const { output } = await generateText({
        model: google(id),
        output: Output.object({ schema }),
        system,
        prompt,
        maxOutputTokens: 2048,
        providerOptions: {
          google: {
            thinkingConfig: { thinkingLevel: "low" },
            // School history and biology (wars, reproduction...) trip the default filters.
            safetySettings: [
              { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
              { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
              { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
            ],
          },
        },
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(Math.min(left, 16_000)),
      });
      if (isGood(output as T)) return output as T;
      console.warn(`[ai] ${id} failed the quality check`);
      lowQuality ??= output as T;
    } catch (e) {
      console.error(`[ai] ${id} failed:`, e);
      if ((e as { statusCode?: number }).statusCode === 429) rateLimited = true;
    }
  }
  if (lowQuality !== undefined) return lowQuality;
  throw rateLimited
    ? new UserError("A lot of people are using this right now. Please wait a minute and try again.", 429)
    : new UserError("The AI didn't respond properly this time. Please try again.", 502);
}

// Basic per-IP limit. In memory, so it resets with the server instance.
const hits = new Map<string, number[]>();
export function checkRate(req: Request, perMinute = 10) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= perMinute) throw new UserError("That's a lot of requests. Please wait a minute and try again.", 429);
  hits.set(ip, [...recent, now]);
}

export const BLOCKED_REPLY = {
  English: "I can't help with that here. If something is worrying or upsetting you, please talk to an adult you trust, like a parent, teacher or school counselor. If you or someone else is in danger, call 112 or your local emergency number.\n\nWhenever you're ready, we can get back to your lesson.",
  Turkish: "Bu konuda burada yardımcı olamıyorum. Seni endişelendiren ya da üzen bir şey varsa lütfen güvendiğin bir yetişkinle konuş: ailen, öğretmenin ya da rehber öğretmenin olabilir. Sen ya da başka biri tehlikedeyse 112'yi ara.\n\nHazır olduğunda dersimize dönebiliriz.",
};

/** Streams a chat reply. Falls back to the next model only until the first words arrive. */
// Chat favours speed: the fastest model first, then the same fallbacks as lesson planning.
export const CHAT_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"];

export async function streamReply(system: string, messages: ModelMessage[], blockedReply: string, models: string[] = MODELS): Promise<ReadableStream<Uint8Array>> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("GOOGLE_GENERATIVE_AI_API_KEY is not set");
    throw new UserError("The AI service isn't set up yet. Please try again later.", 503);
  }
  const enc = new TextEncoder();
  let rateLimited = false;
  for (const id of models) {
    const ctrl = new AbortController();
    let timer = setTimeout(() => ctrl.abort(), 30_000);
    const result = streamText({
      model: google(id),
      system,
      messages,
      maxRetries: 0,
      maxOutputTokens: 600,
      abortSignal: ctrl.signal,
      onError: () => {},
      providerOptions: { google: { thinkingConfig: { thinkingLevel: "minimal" } } },
    });
    const parts = result.fullStream[Symbol.asyncIterator]();
    // Resolves with the next piece of text, or null when the reply is complete. Throws on failure.
    const next = async (): Promise<string | null> => {
      for (;;) {
        const { done, value } = await parts.next();
        if (done) { if (ctrl.signal.aborted) throw new Error("timed out"); return null; }
        if (value.type === "error") throw value.error;
        if (value.type === "abort") throw new Error("timed out");
        if (value.type === "text-delta" && value.text) return value.text;
        if (value.type === "finish" && value.finishReason === "content-filter") return "\u0000";
      }
    };
    try {
      const first = await next();
      clearTimeout(timer);
      if (first === null) throw new Error("empty reply");
      timer = setTimeout(() => ctrl.abort(), 60_000);
      return new ReadableStream({
        async start(out) {
          try {
            for (let t: string | null = first; t !== null; t = await next()) {
              if (t === "\u0000") { out.enqueue(enc.encode("\n\n" + blockedReply)); break; }
              out.enqueue(enc.encode(t));
            }
            out.close();
          } catch (e) {
            console.error(`[ai] ${id} stopped mid-reply:`, e);
            out.error(e);
          } finally {
            clearTimeout(timer);
          }
        },
        cancel() { ctrl.abort(); },
      });
    } catch (e) {
      clearTimeout(timer);
      ctrl.abort();
      console.error(`[ai] ${id} failed:`, e);
      if ((e as { statusCode?: number }).statusCode === 429) rateLimited = true;
    }
  }
  throw rateLimited
    ? new UserError("A lot of people are using this right now. Please wait a minute and try again.", 429)
    : new UserError("The tutor didn't respond this time. Please try again.", 502);
}
