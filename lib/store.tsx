"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import type { AppState } from "./types";
import { CONVOS, VOCAB } from "./content";

const STORAGE_KEY = "learnii";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}
function dayIndex(): number {
  // Mon=0 .. Sun=6
  return (new Date().getDay() + 6) % 7;
}

const DEFAULT_STATE: AppState = {
  name: "เพื่อน",
  streak: 0,
  xp: 0,
  goalDone: 0,
  goalTarget: 3,
  week: [0, 0, 0, 0, 0, 0, 0],
  mastered: {},
  convoDone: [],
  lastActive: "",
};

// A friendly starting point for the demo so the dashboard isn't empty.
const SEED_STATE: AppState = {
  ...DEFAULT_STATE,
  streak: 4,
  xp: 340,
  goalDone: 1,
  week: [1, 1, 1, 0, 1, 0, 0],
  lastActive: today(),
};

interface StoreValue {
  state: AppState;
  ready: boolean;
  setName: (n: string) => void;
  addXP: (n: number) => void;
  completeConvo: (id: string) => void;
  gradeVocab: (id: string, good: boolean) => void;
  reset: () => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const StoreCtx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(SEED_STATE);
  const [ready, setReady] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // hydrate from localStorage
  useEffect(() => {
    let loaded: AppState = SEED_STATE;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) loaded = { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    // streak / daily-goal roll-over
    const t = today();
    if (loaded.lastActive && loaded.lastActive !== t) {
      const prev = new Date(loaded.lastActive);
      const diff = Math.round((Date.now() - prev.getTime()) / 86400000);
      if (diff > 1) loaded.streak = 0; // missed a day
      loaded.goalDone = 0; // new day, reset daily goal
    }
    loaded.lastActive = t;
    loaded.week[dayIndex()] = Math.max(loaded.week[dayIndex()], 1);
    setState(loaded);
    setReady(true);
  }, []);

  // persist
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, ready]);

  const markActive = (s: AppState): AppState => {
    const t = today();
    const week = [...s.week];
    week[dayIndex()] = 1;
    let streak = s.streak;
    if (s.lastActive !== t) streak = s.streak + 1; // first activity today
    return { ...s, lastActive: t, week, streak };
  };

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout((toast as any)._t);
    (toast as any)._t = window.setTimeout(() => setToastMsg(null), 2000);
  }, []);

  const addXP = useCallback((n: number) => {
    setState((s) => markActive({ ...s, xp: s.xp + n }));
  }, []);

  const setName = useCallback((n: string) => {
    setState((s) => ({ ...s, name: n || "เพื่อน" }));
  }, []);

  const completeConvo = useCallback((id: string) => {
    setState((s) => {
      if (s.convoDone.includes(id)) return markActive({ ...s, xp: s.xp + 30 });
      return markActive({
        ...s,
        convoDone: [...s.convoDone, id],
        goalDone: Math.min(s.goalTarget, s.goalDone + 1),
        xp: s.xp + 30,
      });
    });
  }, []);

  const gradeVocab = useCallback((id: string, good: boolean) => {
    setState((s) => {
      const cur = s.mastered[id] || 0;
      const next = good ? Math.min(5, cur + 1) : Math.max(0, cur - 1);
      const mastered = { ...s.mastered, [id]: next };
      return markActive({ ...s, mastered, xp: good ? s.xp + 5 : s.xp });
    });
  }, []);

  const reset = useCallback(() => {
    setState({ ...DEFAULT_STATE, lastActive: today(), week: [0, 0, 0, 0, 0, 0, 0] });
  }, []);

  return (
    <StoreCtx.Provider
      value={{ state, ready, setName, addXP, completeConvo, gradeVocab, reset, toast, toastMsg }}
    >
      {children}
    </StoreCtx.Provider>
  );
}

export function useStore(): StoreValue {
  const v = useContext(StoreCtx);
  if (!v) throw new Error("useStore must be used within StoreProvider");
  return v;
}

// selectors / derived helpers
export function levelInfo(xp: number) {
  const lvl = Math.max(1, Math.floor(xp / 500) + 1);
  const base = (lvl - 1) * 500;
  return { lvl, into: xp - base, need: 500, pct: Math.round(((xp - base) / 500) * 100) };
}
export function dueCount(mastered: Record<string, number>) {
  return VOCAB.filter((v) => (mastered[v.id] || 0) < 3).length;
}
export function masteredCount(mastered: Record<string, number>) {
  return Object.values(mastered).filter((b) => b >= 3).length;
}
export function nextConvo(convoDone: string[]) {
  return CONVOS.find((c) => !convoDone.includes(c.id)) || CONVOS[0];
}
