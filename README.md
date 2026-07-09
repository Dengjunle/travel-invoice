# 旅游票根卡片生成器（Travel Ticket）

一款 Google Chrome 浏览器扩展。把旅行照片拖进来，自动读取拍摄信息、提取主题色，一键生成专属"旅游票根卡片"并导出为图片。

## 核心能力

- 🖼️ **拖拽导入 + 批量**：拖入单张或多张旅行照片，底部批次条统一管理（选择/删除/排序/追加）
- 🎴 **多模板切换**：内置经典票根 / 拍立得 / 明信片 / 极简 / 胶片 5 套版式，数据驱动可扩展
- 📐 **尺寸自定义**：左侧按比例选择（1:1、3:4、4:3、9:16、16:9）或自由输入宽高
- 📋 **信息读取**：右侧自动读取拍摄日期、设备名称（EXIF），支持自定义位置与专属票根编码（`TR-YYMMDD-XXXX`）
- 🎨 **主题色提取**：自动读取图片主题色，打造卡片背景与文字配色；可换一组、可锁定
- 💾 **导出**：单张高清 PNG/JPG（1x/2x/3x），或批量打包 zip 下载
- 🔒 **隐私**：纯前端，图片不上传服务器，离线可用，无历史记录留存

## 文档

- 需求文档：[`docs/PRD.md`](docs/PRD.md)

## 技术栈

Chrome Manifest V3 · TypeScript · Vue 3 · Vite · @crxjs/vite-plugin · Canvas 2D · exifr · jszip

## 开发

```bash
pnpm install      # 安装依赖
pnpm dev          # 启动开发（HMR），生成可加载的开发版扩展
```

### 在 Chrome 中加载调试

1. 执行 `pnpm dev`（保持运行）。
2. 打开 `chrome://extensions/`，开启右上角"开发者模式"。
3. 点击"加载已解压的扩展程序"，选择项目根目录下 crxjs 输出的目录（通常为 `dist/` 或带 `.vite` 标识的目录，控制台会打印路径）。
4. 打开新标签页即进入工作台；修改代码后扩展自动热更新。

> 若用生产构建调试：执行 `pnpm build`，然后加载 `dist/`，修改后需点"刷新"。

### 构建

```bash
pnpm build       # 类型检查 + 生产构建到 dist/
```

### 打包上架 zip

```bash
pnpm pack        # 构建并打包为 dist-zip/travel-invoice-v<version>.zip（manifest 在根目录）
```

### 生成图标

```bash
node scripts/gen-icons.mjs   # 重新生成 public/icons 下的图标
```

## 上架 Chrome Web Store

1. 注册 [开发者账号](https://chrome.google.com/webstore/devconsole)（一次性 5 美元）。
2. 执行 `pnpm pack` 得到 zip。
3. 准备素材：128×128 图标、3~5 张截图（1280×800）、简短/详细描述。
4. 在开发者后台上传 zip → 填写信息 → 隐私声明（声明不收集数据、纯本地处理）→ 提交审核。
5. 审核通过后发布。详见 [`docs/PRD.md`](docs/PRD.md) 第 4 章。

## 项目结构

```
travel-invoice/
├── docs/PRD.md                 # 需求文档
├── public/icons/               # 扩展图标
├── scripts/                    # gen-icons / pack 工具脚本
├── src/
│   ├── background/index.ts     # Service Worker（MV3）
│   ├── newtab/                 # 工作台主界面
│   │   ├── App.vue
│   │   ├── main.ts / styles.css
│   │   └── components/         # DropZone / LeftPanel / RightPanel /
│   │                           # TemplateBar / BatchStrip / CardPreview
│   ├── templates/              # 5 套卡片模板（数据驱动）+ types
│   ├── lib/                    # exif / colorExtract / canvasRender /
│   │                           # ticketCode / export / batchExport
│   ├── stores/useBatch.ts      # 批次状态管理（单例 composable）
│   └── types.ts                # 共享类型
├── manifest.config.ts          # MV3 manifest（由 crxjs 编译）
├── vite.config.ts
└── package.json
```

## 状态

✅ MVP 开发完成（M1–M7）：导入/EXIF/配色/模板渲染/预览/单张与批量导出/打包均已完成并通过构建。