import { expect, test } from "@playwright/test";
import corpus from "../src-tauri/crates/yijing/data/zh-CN/64gua.json" with { type: "json" };
import trigrams from "../src-tauri/crates/yijing/data/zh-CN/xian-tian-8gua.json" with { type: "json" };
import traditionalCorpus from "../src-tauri/crates/yijing/data/zh-Hant/64gua.json" with { type: "json" };
import traditionalTrigrams from "../src-tauri/crates/yijing/data/zh-Hant/xian-tian-8gua.json" with { type: "json" };
import englishCorpus from "../src-tauri/crates/yijing/data/en/64gua.json" with { type: "json" };
import englishTrigrams from "../src-tauri/crates/yijing/data/en/xian-tian-8gua.json" with { type: "json" };

test.use({ locale: "zh-CN" });

function fixture(
  pattern: string,
  entries: Omit<(typeof corpus)[number], "symbol">[] = corpus,
  diagrams = trigrams,
) {
  const ordinal = entries.findIndex((entry) => entry.id === pattern) + 1;
  const gua = entries[ordinal - 1];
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
    upper: diagrams.find(({ id }) => id === pattern.slice(3)),
    lower: diagrams.find(({ id }) => id === pattern.slice(0, 3)),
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

test.describe("reading language", () => {
  test.use({ locale: "zh-TW" });

  test("uses the system language and preserves the current hexagram when switching", async ({ page }) => {
    await page.addInitScript(({ traditional, simplified, english }) => {
      let failFirstEnglishRead = true;
      Object.defineProperty(window, "__TAURI_INTERNALS__", {
        value: {
          invoke: async (command: string, args: { locale: string; pattern?: string; position?: number }) => {
            if (command === "draw_hexagram") {
              if (args.locale === "zh-Hant") return traditional.qian;
              if (args.locale === "en") return english.qian;
            }
            if (command === "flip_line" && args.locale === "zh-Hant" && args.pattern === traditional.qian.pattern && args.position === 1) {
              return traditional.tongRen;
            }
            if (command === "read_hexagram" && args.pattern === traditional.tongRen.pattern) {
              if (args.locale === "zh-CN") return simplified.tongRen;
              if (args.locale === "en") {
                if (failFirstEnglishRead) {
                  failFirstEnglishRead = false;
                  throw new Error("First language change failed");
                }
                return english.tongRen;
              }
            }
            throw new Error("Unexpected IPC call");
          },
        },
      });
    }, {
      traditional: {
        qian: fixture("111111", traditionalCorpus, traditionalTrigrams),
        tongRen: fixture("101111", traditionalCorpus, traditionalTrigrams),
      },
      simplified: { tongRen: fixture("101111") },
      english: {
        qian: fixture("111111", englishCorpus, englishTrigrams),
        tongRen: fixture("101111", englishCorpus, englishTrigrams),
      },
    });

    await page.goto("/");
    const language = page.getByRole("combobox");
    const title = page.getByRole("heading", { level: 1 });
    const root = page.locator("html");
    await expect(root).toHaveAttribute("lang", "zh-Hant");
    await expect(page).toHaveTitle("I Ching");
    await expect(title).toHaveText("乾");
    await expect(page.getByRole("region", { name: "卦文" })).toContainText("萬物資始");
    await page.getByRole("button", { name: "二爻，陽爻，切換為陰爻" }).click();
    await expect(title).toHaveText("同人");

    await language.selectOption("zh-CN");
    await expect(root).toHaveAttribute("lang", "zh-CN");
    await expect(page.getByRole("banner").getByText("I Ching", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "六爻" }).locator(".active")).toContainText("六二");
    await language.selectOption("en");
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(language).toHaveValue("zh-CN");

    await language.selectOption("en");
    await expect(title).toHaveText("Tóng rén");
    await expect(root).toHaveAttribute("lang", "en");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Six lines" }).locator(".active")).toContainText(
      fixture("101111", englishCorpus, englishTrigrams).lines[1].passage.text,
    );
    await expect(page.getByText("James Legge · The Yî King (1882)")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      await page.evaluate(() => window.innerWidth),
    );

    await page.reload();
    await expect(language).toHaveValue("en");
    await expect(page).toHaveTitle("I Ching");
    await expect(title).toHaveText("Qián");
  });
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
