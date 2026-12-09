import { expect, test } from "@playwright/test";
import corpus from "../src-tauri/crates/yijing/data/zh-CN/64gua.json" with { type: "json" };
import trigrams from "../src-tauri/crates/yijing/data/zh-CN/xian-tian-8gua.json" with { type: "json" };

function fixture(pattern: string) {
  const ordinal = corpus.findIndex((entry) => entry.id === pattern) + 1;
  const gua = corpus[ordinal - 1];
  const passage = (position: number) => ({
    text: gua.yao_ci[position],
    image: gua.xiao_xiang[position],
  });

  return {
    pattern,
    ordinal,
    name: gua.name,
    judgment: gua.gua_ci,
    commentary: gua.tuan_ci,
    image: gua.da_xiang,
    upper: trigrams.find(({ id }) => id === pattern.slice(3)),
    lower: trigrams.find(({ id }) => id === pattern.slice(0, 3)),
    lines: [...pattern].map((bit, position) => ({ yang: bit === "1", passage: passage(position) })),
    extra: gua.yao_ci.length === 7 ? passage(6) : null,
  };
}

test("renders every text layer and flips the displayed bottom and top lines", async ({ page }) => {
  const qian = fixture("111111");
  const gou = fixture("011111");
  const guai = fixture("111110");
  const kun = fixture("000000");

  // Browser layout tests use the same response shape as the native Rust commands.
  await page.addInitScript(({ qian, gou, guai, kun }) => {
    Object.defineProperty(window, "__TAURI_INTERNALS__", {
      value: {
        invoke: async (
          command: string,
          args: { locale: string; pattern?: string; position?: number; current?: string | null },
        ) => {
          if (args.locale !== "zh-CN") throw new Error("Unexpected locale");
          if (command === "draw_hexagram" && args.current === null) return qian;
          if (command === "draw_hexagram" && args.current === guai.pattern) return kun;
          if (command === "flip_line") {
            if (args.pattern === qian.pattern && args.position === 0) return gou;
            if (args.pattern === gou.pattern && args.position === 0) return qian;
            if (args.pattern === qian.pattern && args.position === 5) return guai;
          }
          throw new Error("Unexpected IPC call");
        },
      },
    });
  }, { qian, gou, guai, kun });

  await page.goto("/");
  const lines = page.getByRole("group", { name: "点击任一爻，切换阴阳" }).getByRole("button");
  const guaText = page.getByRole("region", { name: "卦文" });
  const lineText = page.getByRole("region", { name: "六爻" });

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("乾");
  await expect(lines).toHaveCount(6);
  await expect(lines.first()).toHaveAccessibleName("上爻，阳爻，切换为阴爻");
  await expect(lines.last()).toHaveAccessibleName("初爻，阳爻，切换为阴爻");
  await expect(guaText).toContainText(qian.judgment);
  await expect(guaText).toContainText(qian.commentary);
  await expect(guaText).toContainText(qian.image);
  for (const line of qian.lines) {
    await expect(lineText).toContainText(line.passage.text);
    await expect(lineText).toContainText(line.passage.image);
  }
  await expect(lineText).toContainText("用九");

  await lines.last().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("姤");
  await expect(lines.last()).toHaveAccessibleName("初爻，阴爻，切换为阳爻");
  await expect(guaText).toContainText(gou.judgment);
  await expect(lineText.locator(".active")).toContainText(gou.lines[0].passage.text);
  await expect(lineText).not.toContainText("用九");

  await lines.last().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("乾");
  await lines.first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("夬");
  await expect(lineText.locator(".active")).toContainText(guai.lines[5].passage.image);

  await page.getByRole("button", { name: "换一卦" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("坤");
  await expect(lineText.locator(".active")).toHaveCount(0);
  await expect(lineText).toContainText("用六");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => window.innerWidth),
  );
});

test("can retry a failed initial draw", async ({ page }) => {
  await page.addInitScript((gua) => {
    let attempts = 0;
    Object.defineProperty(window, "__TAURI_INTERNALS__", {
      value: {
        invoke: async () => {
          if (attempts++ === 0) throw new Error("Initial draw failed");
          return gua;
        },
      },
    });
  }, fixture("111111"));

  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("卦象加载失败");
  await page.getByRole("button", { name: "重试" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("乾");
  await expect(page.getByRole("alert")).toHaveCount(0);
});
