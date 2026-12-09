export const locale = "zh-CN";

export const copy = {
  title: "读易经",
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
};
