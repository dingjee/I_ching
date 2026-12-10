const simplifiedChinese = {
  language: "阅读语言",
  draw: "换一卦",
  loading: "正在起卦…",
  error: "卦象加载失败，请重试。",
  retry: "重试",
  ordinal: (number: string) => `第 ${number} 卦`,
  upper: "上卦",
  lower: "下卦",
  yin: "阴",
  yang: "阳",
  linePositions: ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"],
  flip: (position: string, from: string, to: string) => `${position}，${from}爻，切换为${to}爻`,
  changed: (name: string, position: string, polarity: string) =>
    `${name}卦，${position}已变为${polarity}爻`,
  drawn: (name: string) => `当前卦象：${name}卦`,
  diagramHint: "点击任一爻，切换阴阳",
  guaText: "卦文",
  judgment: "卦辞",
  commentary: "彖传",
  image: "大象",
  lineText: "六爻",
  lineImage: "小象",
  source: "底本：@freizl/yijing",
};

const traditionalChinese: typeof simplifiedChinese = {
  language: "閱讀語言",
  draw: "換一卦",
  loading: "正在起卦…",
  error: "卦象載入失敗，請重試。",
  retry: "重試",
  ordinal: (number) => `第 ${number} 卦`,
  upper: "上卦",
  lower: "下卦",
  yin: "陰",
  yang: "陽",
  linePositions: ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"],
  flip: (position, from, to) => `${position}，${from}爻，切換為${to}爻`,
  changed: (name, position, polarity) => `${name}卦，${position}已變為${polarity}爻`,
  drawn: (name) => `目前卦象：${name}卦`,
  diagramHint: "點選任一爻，切換陰陽",
  guaText: "卦文",
  judgment: "卦辭",
  commentary: "彖傳",
  image: "大象",
  lineText: "六爻",
  lineImage: "小象",
  source: "底本：朱熹《周易本義》",
};

const english: typeof simplifiedChinese = {
  language: "Reading language",
  draw: "Draw again",
  loading: "Drawing a hexagram…",
  error: "Could not load the hexagram. Please try again.",
  retry: "Retry",
  ordinal: (number) => `Hexagram ${number}`,
  upper: "Upper",
  lower: "Lower",
  yin: "Yin",
  yang: "Yang",
  linePositions: ["1st", "2nd", "3rd", "4th", "5th", "6th"],
  flip: (position, from, to) => `${position} line, ${from}. Change to ${to}.`,
  changed: (name, position, polarity) => `${name}. The ${position} line changed to ${polarity}.`,
  drawn: (name) => `Current hexagram: ${name}`,
  diagramHint: "Select a line to switch between yin and yang",
  guaText: "Hexagram text",
  judgment: "Judgment",
  commentary: "Commentary on the Judgment",
  image: "Image",
  lineText: "Six lines",
  lineImage: "Line Image",
  source: "James Legge · The Yî King (1882)",
};

export const translations = {
  "zh-CN": simplifiedChinese,
  "zh-Hant": traditionalChinese,
  en: english,
};

export type Locale = keyof typeof translations;

export const languages = [
  { locale: "zh-CN", label: "简体中文" },
  { locale: "zh-Hant", label: "繁體中文" },
  { locale: "en", label: "English" },
] as const satisfies readonly { locale: Locale; label: string }[];

const localeKey = "reading-language";

export function isLocale(value: string | null): value is Locale {
  return languages.some(({ locale }) => locale === value);
}

export function preferredLocale(): Locale {
  try {
    const saved = localStorage.getItem(localeKey);
    if (isLocale(saved)) return saved;
  } catch {
    // Language selection also works when storage is unavailable.
  }

  for (const language of navigator.languages) {
    const [base, ...subtags] = language.toLowerCase().split("-");
    if (base === "en") return "en";
    if (base === "zh") {
      if (subtags.includes("hant")) return "zh-Hant";
      if (subtags.includes("hans")) return "zh-CN";
      return subtags.some((tag) => ["tw", "hk", "mo"].includes(tag)) ? "zh-Hant" : "zh-CN";
    }
  }
  return "zh-CN";
}

export function rememberLocale(locale: Locale) {
  try {
    localStorage.setItem(localeKey, locale);
  } catch {
    // Language selection also works when storage is unavailable.
  }
}
