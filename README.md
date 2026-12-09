# 读易经

打开应用随机显示一卦。点击任一爻可切换阴阳，卦名、上下卦、卦辞、彖传、大象、爻辞和小象随之更新。乾、坤另附用九、用六。「换一卦」从其余六十三卦中随机抽取。应用内置简体中文《周易》语料，可离线阅读。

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

Intel Mac 模拟器使用 `x86_64-apple-ios`。仓库包含 Xcode 工程。iOS 使用 `Duyijing` 作为包和可执行文件名，以兼容模拟器的 WebKit 初始化。主屏幕仍显示「读易经」。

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

扩充繁体中文和英文时，在 Rust 核心的 `data/` 下添加对应语料和 `Locale` 分支，并在界面文案模块添加同语种文案。各语种沿用相同的六爻编码和卦序。

简体语料沿用旧项目的 [@freizl/yijing 2.1.0](https://github.com/freizl/yijing)，授权文件随数据保留。大有九二的爻辞已按 [《周易传义合订》](https://ctext.org/wiki.pl?chapter=821772&if=gb&remap=gb) 校正。

## 检查

```sh
cargo test --locked --manifest-path src-tauri/Cargo.toml -p yijing
bun run build
bunx playwright install chromium webkit
bun run test:e2e
```

浏览器测试模拟 Tauri 命令，覆盖桌面和 iPhone 尺寸的界面。使用 `bun run tauri dev` 或 `bun run tauri ios dev` 调试界面与 Rust 的完整调用。
