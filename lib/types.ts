export type Level = "beg" | "int" | "adv";

export interface ChoiceOption {
  en: string;
  th: string;
  best?: boolean;
}

export interface NpcTurn {
  who: string;
  en: string;
  th: string;
}

export interface ChoiceTurn {
  q: string;
  options: ChoiceOption[];
  coach: string;
}

export type ConvoTurn = NpcTurn | ChoiceTurn;

export function isChoice(t: ConvoTurn): t is ChoiceTurn {
  return (t as ChoiceTurn).options !== undefined;
}

export interface Conversation {
  id: string;
  icon: string;
  bg: string;
  title: string;
  th: string;
  level: Level;
  turns: ConvoTurn[];
}

export interface SpeakItem {
  id: string;
  en: string;
  th: string;
}

export interface SpeakGroup {
  cat: string;
  items: SpeakItem[];
}

export interface VocabWord {
  id: string;
  w: string;
  pos: string;
  mean: string;
  def: string;
  ex: string;
}

export interface AppState {
  name: string;
  streak: number;
  xp: number;
  goalDone: number;
  goalTarget: number;
  week: number[];
  mastered: Record<string, number>;
  convoDone: string[];
  lastActive: string; // ISO date (yyyy-mm-dd)
}
