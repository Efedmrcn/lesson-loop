"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowUp, Lightbulb, MessagesSquare, PencilLine, RotateCcw, Tag, Trash2 } from "lucide-react";
import { currentChats, newId, setChats, useChatStore, type SavedChat } from "@/lib/chat-store";
import { CurriculumNote, CurriculumPicker } from "./curriculum-picker";
import type { CurriculumSubject } from "@/lib/curriculum";

type Msg = { role: "user" | "assistant"; content: string };
type Mode = "explain" | "practice";
type Lang = "English" | "Turkish";

const grades = ["Kindergarten", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];

const curriculumStarters = {
  English: {
    explain: (topic: string) => [`What is ${topic}?`, `Explain ${topic} with an example`, `Quiz me on ${topic}`],
    practice: (topic: string) => [`Give me a ${topic} question to try`, `Help me practice ${topic}`, `I have a ${topic} homework problem`],
  },
  Turkish: {
    explain: (topic: string) => [`${topic} nedir?`, `${topic} konusunu bir örnekle anlat`, `${topic} hakkında bana soru sor`],
    practice: (topic: string) => [`Bana ${topic} ile ilgili bir soru ver`, `${topic} konusunda alıştırma yapmama yardım et`, `${topic} ile ilgili bir ödevim var`],
  },
};

const copy = {
  English: {
    placeholder: "Type your question…",
    explain: { title: "What would you like to understand?", starters: ["Why is the sky blue?", "What is a fraction?", "How do plants eat?"], chips: ["Explain it more simply", "Give me an example", "Quiz me on this"] },
    practice: { title: "Let's solve something together", starters: ["Give me a question to try", "Help me solve 3x + 5 = 20", "I have a homework problem"], chips: ["Give me a hint", "I'm still stuck", "Just tell me the answer"] },
    myChats: "My chats", noLabel: "No subject", labelLabel: "Subject or course", labelPlaceholder: "e.g. Math, Grade 9",
    savedNote: "Chats are saved in this browser. Open the same browser to see them again.", saveFailed: "Your browser isn't saving chats right now, so this one won't be kept.",
    del: "Delete", confirmDelete: "Delete this chat? This can't be undone.", newChat: "New chat",
  },
  Turkish: {
    placeholder: "Sorunu yaz…",
    explain: { title: "Neyi anlamak istersin?", starters: ["Gökyüzü neden mavi?", "Kesir nedir?", "Bitkiler nasıl beslenir?"], chips: ["Daha basit anlat", "Bir örnek ver", "Bana soru sor"] },
    practice: { title: "Hadi birlikte çözelim", starters: ["Bana çözecek bir soru ver", "3x + 5 = 20 sorusunu çözmeme yardım et", "Bir ödev sorum var"], chips: ["Bir ipucu ver", "Hâlâ takıldım", "Cevabı söyle"] },
    myChats: "Sohbetlerim", noLabel: "Ders belirtilmemiş", labelLabel: "Ders veya konu", labelPlaceholder: "örn. Matematik 9. sınıf",
    savedNote: "Sohbetler bu tarayıcıda kaydedilir. Tekrar görmek için aynı tarayıcıyı kullan.", saveFailed: "Tarayıcın şu an sohbetleri kaydedemiyor, bu sohbet saklanmayacak.",
    del: "Sil", confirmDelete: "Bu sohbet silinsin mi? Geri alınamaz.", newChat: "Yeni sohbet",
  },
};

const field = "w-full rounded-xl border border-line bg-white px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-60";

export function StudentChat() {
  const [grade, setGrade] = useState("Grade 6");
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState<Lang>("English");
  const [mode, setMode] = useState<Mode>("explain");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { chats, saveOk } = useChatStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  // Set only right after picking a unit from the MEB curriculum browser; used to label/title the chat
  // once it's first saved, and to make the starter questions name that topic.
  const [curriculumPick, setCurriculumPick] = useState<{ subject: CurriculumSubject; topic: string } | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, error]);
  useEffect(() => () => ctrl.current?.abort(), []);

  // Saves the conversation under this id. Called once the reply is complete, or when it failed, so a half-streamed reply is never stored.
  function save(id: string, msgs: Msg[]) {
    const all = currentChats();
    const old = all.find((c) => c.id === id);
    const first = msgs.find((m) => m.role === "user")?.content ?? "";
    const next: SavedChat = {
      id,
      title: old?.title ?? curriculumPick?.topic ?? (first.slice(0, 60) || "Chat"),
      label: old?.label ?? curriculumPick?.subject ?? "",
      grade, topic, language, mode,
      updatedAt: Date.now(),
      messages: msgs,
    };
    setChats([next, ...all.filter((c) => c.id !== id)]);
  }

  async function ask(history: Msg[], id: string) {
    const c = new AbortController();
    ctrl.current = c;
    setBusy(true); setError("");
    setMessages([...history, { role: "assistant", content: "" }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only the recent part of a long chat is sent.
        body: JSON.stringify({ grade, topic, language, mode, messages: history.slice(-12) }),
        signal: c.signal,
      }).catch(() => { throw new Error("We couldn't connect. Check your internet connection and try again."); });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "The tutor didn't respond this time. Please try again.");
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          text += value;
          setMessages([...history, { role: "assistant", content: text }]);
        }
      } catch {
        throw new Error("The reply was cut off. Please try again.");
      }
      if (!text.trim()) throw new Error("The tutor didn't respond this time. Please try again.");
      save(id, [...history, { role: "assistant", content: text }]);
    } catch (e) {
      if (c.signal.aborted) return;
      setMessages(history);
      save(id, history);
      setError((e as Error).message);
    } finally {
      if (ctrl.current === c) { ctrl.current = null; setBusy(false); }
    }
  }

  function send(text: string) {
    const t = text.trim();
    if (!t || ctrl.current) return;
    setDraft("");
    // If the last attempt failed, the new message replaces the unanswered one.
    const base = messages.at(-1)?.role === "user" ? messages.slice(0, -1) : messages;
    const id = activeId ?? newId();
    if (!activeId) setActiveId(id);
    ask([...base, { role: "user", content: t }], id);
  }

  function reset() {
    ctrl.current?.abort();
    ctrl.current = null;
    setBusy(false); setMessages([]); setError(""); setDraft(""); setActiveId(null); setCurriculumPick(null);
  }

  function openChat(c: SavedChat) {
    if (busy) return;
    setActiveId(c.id);
    setMessages(c.messages);
    setGrade(c.grade); setTopic(c.topic); setLanguage(c.language); setMode(c.mode);
    setError(""); setDraft(""); setCurriculumPick(null);
  }

  function removeChat(c: SavedChat) {
    if (busy || !window.confirm(t.confirmDelete)) return;
    setChats(currentChats().filter((x) => x.id !== c.id));
    if (activeId === c.id) reset();
  }

  function setLabel(id: string, label: string) {
    setChats(currentChats().map((c) => (c.id === id ? { ...c, label: label.slice(0, 40) } : c)));
  }

  const t = copy[language];
  const m = t[mode];
  const starters = curriculumPick ? curriculumStarters[language][mode](curriculumPick.topic) : m.starters;
  const activeChat = chats.find((c) => c.id === activeId);
  const labels = useMemo(() => [...new Set(chats.map((c) => c.label.trim()).filter(Boolean))].sort(), [chats]);
  const groups = useMemo(() => {
    const map = new Map<string, SavedChat[]>();
    for (const c of chats) {
      const k = c.label.trim();
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    // Named subjects A–Z, then unlabeled chats last. Chats inside a group stay newest first.
    return [...map.entries()].sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b, language === "Turkish" ? "tr" : "en")));
  }, [chats, language]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm font-bold text-brand">For students</p>
      <h1 className="mt-1 text-3xl font-extrabold">Student Chatbot</h1>
      <p className="mt-2 text-muted">Ask about anything you&apos;re learning. When it&apos;s a problem to solve, you&apos;ll get hints so you can crack it yourself.</p>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[20rem_1fr]">
        <aside className="space-y-4 rounded-2xl border border-line bg-white p-5">
          <fieldset>
            <legend className="text-sm font-bold">I want to</legend>
            <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
              {([["explain", "Understand", Lightbulb], ["practice", "Practice", PencilLine]] as const).map(([id, label, Icon]) => (
                <button key={id} type="button" aria-pressed={mode === id} disabled={busy} onClick={() => setMode(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition disabled:opacity-60 ${mode === id ? "bg-brand text-white" : "text-muted hover:text-ink"}`}>
                  <Icon className="size-4" aria-hidden />{label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-bold">My grade
            <select className={`${field} mt-1 font-normal`} value={grade} disabled={busy} onChange={(e) => setGrade(e.target.value)}>
              {grades.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="sc-topic" className="block text-sm font-bold">Topic <span className="font-normal text-muted">(optional)</span></label>
              {!busy && <CurriculumPicker grade={grade} language={language} onPick={(p) => { setGrade(p.grade); setTopic(p.topic); setCurriculumPick({ subject: p.subject, topic: p.topic }); }} />}
            </div>
            <input id="sc-topic" className={`${field} mt-1 font-normal`} placeholder="e.g. Fractions" maxLength={300} value={topic} disabled={busy}
              onChange={(e) => { setTopic(e.target.value); setCurriculumPick(null); }} />
            <CurriculumNote language={language} />
          </div>
          <label className="block text-sm font-bold">Language
            <select className={`${field} mt-1 font-normal`} value={language} disabled={busy} onChange={(e) => setLanguage(e.target.value as Lang)}>
              <option value="English">English</option>
              <option value="Turkish">Türkçe</option>
            </select>
          </label>
          <button type="button" onClick={reset} disabled={!messages.length && !error} className="flex w-full items-center justify-center gap-2 rounded-full border border-line py-2 text-sm font-bold hover:border-brand disabled:opacity-40">
            <RotateCcw className="size-4" aria-hidden />{t.newChat}
          </button>

          <div className="border-t border-line pt-4">
            <h2 className="text-sm font-extrabold">{t.myChats}</h2>
            {chats.length === 0 && <p className="mt-2 text-xs text-muted">{t.savedNote}</p>}
            <div className="mt-2 max-h-80 space-y-3 overflow-y-auto pr-1">
              {groups.map(([label, items]) => (
                <div key={label || "none"}>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                    <Tag className="size-3" aria-hidden />{label || t.noLabel}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {items.map((c) => (
                      <li key={c.id} data-chat-item className={`flex items-center gap-1 rounded-lg pr-1 ${c.id === activeId ? "bg-brand/10" : "hover:bg-paper"}`}>
                        <button type="button" onClick={() => openChat(c)} disabled={busy} aria-current={c.id === activeId ? "true" : undefined}
                          className="min-w-0 flex-1 truncate px-2 py-1.5 text-left text-sm font-semibold disabled:opacity-60">
                          {c.title}
                        </button>
                        <button type="button" onClick={() => removeChat(c)} disabled={busy} aria-label={`${t.del}: ${c.title}`}
                          className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:text-rose-700 disabled:opacity-40">
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="flex h-[min(36rem,75dvh)] flex-col overflow-hidden rounded-2xl border border-line bg-white">
          {activeChat && (
            <div className="flex items-center gap-2 border-b border-line px-4 py-2">
              <Tag className="size-4 shrink-0 text-muted" aria-hidden />
              <label className="flex min-w-0 flex-1 items-center gap-2 text-xs font-bold text-muted">
                <span className="shrink-0">{t.labelLabel}</span>
                <input list="chat-labels" value={activeChat.label} maxLength={40} placeholder={t.labelPlaceholder} onChange={(e) => setLabel(activeChat.id, e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 font-semibold text-ink outline-none hover:border-line focus:border-brand focus:bg-white" />
              </label>
              <datalist id="chat-labels">{labels.map((l) => <option key={l} value={l} />)}</datalist>
            </div>
          )}
          {!saveOk && <p role="status" className="bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">{t.saveFailed}</p>}
          <div ref={log} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
            {!messages.length && (
              <div className="flex min-h-full flex-col items-center justify-center text-center">
                <MessagesSquare className="size-10 text-brand" aria-hidden />
                <h2 className="mt-3 text-lg font-bold">{m.title}</h2>
                <div className="mt-4 flex flex-col gap-2">
                  {starters.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-brand hover:text-brand">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} data-role={msg.role} className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 ${msg.role === "user" ? "ml-auto rounded-br-md bg-brand text-white" : "rounded-bl-md bg-paper"}`}>
                {msg.content || (
                  <span role="status" aria-label="The tutor is thinking" className="flex gap-1 py-2">
                    {[0, 150, 300].map((d) => <span key={d} className="size-2 animate-bounce rounded-full bg-brand motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />)}
                  </span>
                )}
              </div>
            ))}
            {error && (
              <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">
                <AlertCircle className="size-5 shrink-0" aria-hidden />
                <span className="flex-1">{error}</span>
                {messages.at(-1)?.role === "user" && (
                  <button onClick={() => ask(messages, activeId ?? newId())} className="rounded-full bg-brand px-4 py-1.5 font-bold text-white hover:bg-brand-dark">Try again</button>
                )}
              </div>
            )}
          </div>
          <div className="border-t border-line p-3">
            {messages.at(-1)?.role === "assistant" && !busy && (
              <div className="mb-2 flex gap-2 overflow-x-auto">
                {m.chips.map((c) => (
                  <button key={c} onClick={() => send(c)} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-bold text-brand hover:border-brand">{c}</button>
                ))}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex items-end gap-2">
              <textarea aria-label={t.placeholder} placeholder={t.placeholder} rows={1} maxLength={2000} value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } }}
                className={`${field} field-sizing-content max-h-32 resize-none`} />
              <button aria-label="Send" disabled={busy || !draft.trim()} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white hover:bg-brand-dark disabled:opacity-40">
                <ArrowUp className="size-5" aria-hidden />
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
