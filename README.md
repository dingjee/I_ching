# I Ching

打开应用随机显示一卦。点击任一爻可切换阴阳，卦名、上下卦、卦辞、彖传、大象、爻辞和小象随之更新。乾、坤另附用九、用六。「换一卦」从其余六十三卦中随机抽取。

应用内置简体中文、繁体中文和英文，可离线阅读。首次启动采用系统偏好中首个支持的语言，其余情况默认简体中文。可在页首切换阅读语言，当前卦和已选爻位随之保留，语言偏好会在下次打开时沿用。

## 语料版本

### 繁体中文

- **内置版本**采用宋朱熹《周易本義》经传原文，依据 Ruism.org 对清雍正内府覆刊宋咸淳本的校勘转录。保留底本的异体字和文字异读，收录六十四卦的卦辞、爻辞、彖、大象和小象，并按爻位分段。转录来源将这部分标为公有领域。[国立中央图书馆馆藏著录](https://catalog.digitalarchives.tw/item/00/08/61/ca.html) · [转录版本及校记](https://ruism.org/sources#ed-classic-of-changes)
- **对照版本**《周易正義》为王弼、韩康伯注，孔颖达疏。中国哲学书电子化计划提供武英殿《十三經注疏》本影印和数字文本，可供核对传本异文。[《周易》底本说明](https://ctext.org/book-of-changes/zh)

### 英文

- **内置版本**采用理雅各（James Legge）1882 年公有领域初版 *The Yî King*，由牛津 Clarendon Press 出版，属 *The Sacred Books of the East* 第 16 卷。卦辞和爻辞取自正文，彖传取自附录 I，大象和小象取自附录 II。文本以 Ruism.org 校对转录为基础，小象按照原版爻号合并同爻段落。界面卦名采用现代汉语拼音，译文保留理雅各的旧式拼法，排版统一为纯文本。[1882 年初版影印](https://archive.org/details/sacredbooksofchi16conf) · [转录版本及校记](https://ruism.org/sources#ed-classic-of-changes)
- **参考译本**包括 Wilhelm–Baynes 的经典英译、Richard Rutt 从青铜时代背景出发的译注、John Minford 从占筮和义理两个角度解读的译注。这三种译本仅作调研参考。[Princeton University Press](https://press.princeton.edu/books/paperback/9780691284576/the-i-ching-or-book-of-changes) · [Routledge](https://www.routledge.com/The-Book-of-Changes-Zhouyi-A-Bronze-Age-Document/Rutt/p/book/9780700704675) · [Penguin](https://www.penguinrandomhouse.com/books/294076/i-ching-by-translated-with-an-introduction-and-commentary-by-john-minford/9780698153837/)

### 简体中文

简体语料沿用旧项目的 `@freizl/yijing 2.1.0`，授权文件随数据保留。大有九二的爻辞已按《周易传义合订》校正。各版本沿用相同的六爻编码和卦序。[原数据仓库](https://github.com/freizl/yijing) · [《周易传义合订》](https://ctext.org/wiki.pl?chapter=821772&if=gb&remap=gb)

## 开发与打包

安装 Bun、Rust 和目标平台的构建工具，然后执行：

```sh
bun install --frozen-lockfile
```

### macOS

macOS 桌面开发可使用 Xcode Command Line Tools。构建产物位于 `src-tauri/target/release/bundle/macos/`。

```sh
bun run tauri dev
bun run tauri build --bundles app
```

如需打包同时支持 Apple Silicon 和 Intel 的通用应用：

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
bun run tauri build --target universal-apple-darwin --bundles app
```

### iOS / iPadOS

需要完整 Xcode、相应的模拟器运行时以及 Rust iOS 目标。如果当前开发目录指向 Command Line Tools，可在当前终端设置：

```sh
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
export PATH="$DEVELOPER_DIR/usr/bin:$PATH"
rustup target add aarch64-apple-ios aarch64-apple-ios-sim
bun run tauri ios dev
```

Intel Mac 模拟器使用 `x86_64-apple-ios`。仓库包含 Xcode 工程。iOS 主屏幕显示「I Ching」，包和可执行文件使用 `Duyijing`，以兼容模拟器的 WebKit 初始化。

在 Apple Silicon 上构建免签名模拟器归档：

```sh
bun run tauri ios build --target aarch64-sim --no-sign --archive-only
```

真机和分发构建需配置签名。可在本地设置 `APPLE_DEVELOPMENT_TEAM`，并为 `io.github.dingjee.iching` 配置相应的签名与描述文件。使用 `bun run tauri ios build --open` 在 Xcode 内构建或归档。

各平台的构建依赖参见 [Tauri 环境要求](https://v2.tauri.app/start/prerequisites/)。

## 项目结构

- `src/` 是 Vue、TypeScript 和 CSS 实现的共享响应式界面。交互文案集中在 `src/i18n.ts`。
- `src-tauri/src/` 是 Tauri 入口，连接界面与 Rust 命令。
- `src-tauri/crates/yijing/` 是独立 Rust 核心，包含随机起卦、变爻和语料查询。数据和命令的爻位按初爻至上爻排序，卦图从上爻往下绘制。
- `src-tauri/gen/apple/` 是 iOS 的 Xcode 工程。

## 检查

```sh
cargo test --locked --manifest-path src-tauri/Cargo.toml -p yijing
bun run build
bunx playwright install chromium webkit
bun run test:e2e
```

浏览器测试模拟 Tauri 命令，覆盖桌面和 iPhone 尺寸的界面。使用 `bun run tauri dev` 或 `bun run tauri ios dev` 调试界面与 Rust 的完整调用。
