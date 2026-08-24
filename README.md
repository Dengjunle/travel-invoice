# 旅游票根卡片生成器（Travel Ticket）

一款 Google Chrome 浏览器扩展，内置两大模块：

- 🎫 **票根卡片**：把旅行照片拖进来，自动读取拍摄信息、提取主题色，一键生成专属"旅游票根卡片"并导出为图片。
- 🧩 **拼图**：把多张照片拼成网格布局或长图拼接，自定义比例 / 边框 / 圆角 / 背景 / 水印，一键导出或复制到剪贴板。

👉 **[在 Chrome 网上应用店安装](https://chromewebstore.google.com/detail/pkplncpmflboahpgdicbjnnakefebbik?utm_source=item-share-cb)**

## 核心能力

- 🖼️ **拖拽导入 + 批量**：拖入单张或多张旅行照片，底部批次条统一管理（选择/删除/排序/追加）
- 🎴 **多模板切换**：内置经典票根 / 拍立得 / 明信片 / 极简 / 胶片 5 套版式，数据驱动可扩展
- 📐 **尺寸自定义**：左侧按比例选择（1:1、3:4、4:3、9:16、16:9）或自由输入宽高
- 📋 **信息读取**：右侧自动读取拍摄日期、设备名称（EXIF），支持自定义位置与专属票根编码（`TR-YYMMDD-XXXX`）
- 🎨 **主题色提取**：自动读取图片主题色，打造卡片背景与文字配色；可换一组、可锁定
- 💾 **导出**：单张高清 PNG/JPG（1x/2x/3x），或批量打包 zip 下载
- 🔒 **隐私**：纯前端，图片不上传服务器，离线可用，无历史记录留存

### 🧩 拼图模块

- 🗂️ **布局拼图**：64 个内置预设（1~16 张），含经典网格、左 / 右 / 上下特色大图、中心对称等多种排布，按图片张数自动筛选。
- 🧵 **长图拼接**：横向统一高度 / 竖向统一宽度的长图拼接，按原图最小边输出，不放大失真。
- 🎛️ **样式可调**：画布比例（含 1:1 / 3:4 / 4:3 / 9:16 / 16:9 与自由比例）、边框宽度与颜色、单元格间距、圆角、纯色或图片背景。
- 💧 **水印**：可选文字 / 图片水印，支持平铺与九宫格定位，低密度到高密度可调。
- 🖱️ **交互**：单元格拖拽交换、素材拖入填充、Alt 平移、滚轮缩放、方向键微调，双击复位。
- 📋 **导出 / 复制**：一键下载 PNG/JPG（可选 1080 / 1440 / 2048 / 3000 长边像素），或复制到剪贴板直接粘贴到聊天 / 邮件（需 `clipboardWrite` 权限）。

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
│   ├── newtab/                 # 工作台主界面（票根 + 拼图模块切换）
│   │   ├── App.vue             # 顶部模块切换标签
│   │   ├── main.ts / styles.css
│   │   ├── components/         # DropZone / LeftPanel / RightPanel /
│   │   │                       # TemplateBar / BatchStrip / CardPreview
│   │   ├── components/collage/ # 拼图 UI（工作台 / 画布 / 左右栏 / 素材条 / 缩略图）
│   │   └── components/TicketWorkbench.vue  # 票根工作台
│   ├── collage/                # 拼图模块核心（布局预设 / 几何 / 状态 / 渲染）
│   │   ├── layouts.ts          # 64 个布局预设 + 自动排布算法
│   │   ├── geometry.ts         # 画布 / 单元格 / cover 几何计算
│   │   ├── types.ts            # 类型与常量
│   │   ├── useCollage.ts       # 单例状态管理（composable）
│   │   └── render.ts           # Canvas 渲染 / 导出 / 复制到剪贴板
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

✅ **v1.1.0 已发布**：在 v1.0.0 票根卡片基础上新增 **拼图模块**（布局拼图 64 预设 + 长图拼接、Canvas 渲染导出、复制到剪贴板）。导入 / EXIF / 配色 / 模板渲染 / 预览 / 单张与批量导出 / 打包均已完成并通过构建，并已上架 Chrome 网上应用店。

👉 安装地址：<https://chromewebstore.google.com/detail/pkplncpmflboahpgdicbjnnakefebbik?utm_source=item-share-cb>