import { invoke } from "@tauri-apps/api/core";
import { locale } from "./i18n";

interface Trigram {
  name: string;
  alias: string;
}

interface Passage {
  text: string;
  image: string;
}

interface Line {
  yang: boolean;
  passage: Passage;
}

export interface Hexagram {
  pattern: string;
  ordinal: number;
  name: string;
  judgment: string;
  commentary: string;
  image: string;
  upper: Trigram;
  lower: Trigram;
  /** Indices start at 0 (初爻) and end at 5 (上爻). */
  lines: [Line, Line, Line, Line, Line, Line];
  extra: Passage | null;
}

export function drawHexagram(current?: string) {
  return invoke<Hexagram>("draw_hexagram", { locale, current: current ?? null });
}

export function flipLine(pattern: string, position: number) {
  return invoke<Hexagram>("flip_line", { locale, pattern, position });
}
