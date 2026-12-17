import { useSyncExternalStore } from "react";

export type Role = "user" | "assistant";
export type SavedChat = {
  id: string;
  title: string;
  /** Subject or course, e.g. "Math, Grade 9". Empty = no label. */
  label: string;
  grade: string;
  topic: string;
  language: "English" | "Turkish";
  mode: "explain" | "practice";
  updatedAt: number;
  messages: { role: Role; content: string }[];
};
type State = { chats: SavedChat[]; saveOk: boolean };

const KEY = "lesson-loop:chats:v1";
const MAX_CHATS = 100;
const EMPTY: State = { chats: [], saveOk: true };
const listeners = new Set<() => void>();
let state: State | null = null;

// Storage can be unavailable (private mode, blocked site data), so every call is wrapped and none of them throw.
function readStorage(): SavedChat[] {
  try {
    const data = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(data) ? (data as SavedChat[]).filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages)) : [];
  } catch {
    return [];
  }
}

function writeStorage(chats: SavedChat[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(chats.slice(0, MAX_CHATS)));
    return true;
  } catch {
    return false;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = () => { state = null; onChange(); }; // another tab changed the chats
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function snapshot(): State {
  if (!state) state = { chats: readStorage(), saveOk: true };
  return state;
}

export function useChatStore(): State {
  // The server (and the first render on the client) sees no chats, so the page never mismatches.
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

export function currentChats(): SavedChat[] {
  return snapshot().chats;
}

export function setChats(chats: SavedChat[]) {
  state = { chats, saveOk: writeStorage(chats) };
  emit();
}

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}
