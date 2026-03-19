# 知识讲解AI应用

AI驱动的交互式学习平台，输入知识点即可生成可交互的学习页面。

## 项目简介

这是一个基于 Next.js + TypeScript 开发的教育平台，通过 AI 技术根据用户输入的知识点，自动生成可交互的前端讲解内容。目标是为 K12 学生提供简单有趣的学习体验。

## 核心功能

- 🔤 **自然语言输入**：单一大输入框，无需选择学科/年级
- ⚡ **快速生成**：< 5 秒生成交互式学习页面
- 🎮 **多种交互类型**：选择题、拖拽配对、滑块交互、动画演示
- 🔊 **音效反馈**：答对/答错/点击都有音效
- 🎉 **动画特效**：答对时有彩带庆祝效果
- 🔄 **动态组件加载**：根据AI返回自动选择最佳交互组件

## 技术栈

- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **动画**: Framer Motion
- **特效**: canvas-confetti
- **AI**: Anthropic Claude / OpenAI API（支持配置）

## 快速开始

### 安装依赖

```bash
npm install
```

### 配置环境变量

创建 `.env.local` 文件（可选，用于真实 AI API）：

```env
NEXT_PUBLIC_CLAUDE_API_KEY=your_claude_api_key
NEXT_PUBLIC_OPENAI_API_KEY=your_openai_api_key
```

> 注意：当前版本使用预置演示内容，无需配置 API Key 即可体验所有功能。

### 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

### 构建生产版本

```bash
npm run build
npm start
```

## 项目结构

```
src/
├── app/                      # Next.js App Router
│   ├── page.tsx              # 首页（包含输入和结果显示）
│   ├── layout.tsx            # 根布局
│   └── globals.css           # 全局样式
├── components/               # React 组件
│   └── interactive/          # 交互组件
│       ├── Quiz.tsx          # 选择题组件
│       ├── SliderInteract.tsx # 滑块交互组件
│       ├── DragDrop.tsx      # 拖拽配对组件
│       ├── AnimationDemo.tsx  # 动画演示组件
│       └── ComponentLoader.tsx # 动态组件加载器
├── lib/                     # 工具库
│   ├── ai.ts               # AI 接口封装
│   ├── analyzer.ts          # 知识点分析
│   └── sounds.ts           # 音效管理
└── types/                  # TypeScript 类型定义
```

## MVP 支持的学科

- 数学：分数加减法、图形面积/周长、基本运算
- 科学：
  - 物理：浮力原理、简单力学
  - 化学：化学反应基础
  - 生物：细胞结构、光合作用

## MVP 交互类型

| 类型 | 组件 | 说明 | 预设内容 |
|------|------|------|----------|
| 选择题 | Quiz | 点击选择答案，即时反馈 | ✅ |
| 拖拽配对 | DragDrop | 拖拽元素到目标位置 | ✅ |
| 滑块交互 | SliderInteract | 拖动滑块改变数值 | ✅ |
| 动画演示 | AnimationDemo | 动态展示知识点 | ✅ |

## 预设演示内容

| 知识点 | 学科 | 交互类型 | 状态 |
|---------|------|----------|------|
| 圆的面积公式 | 数学 | SliderInteract | ✅ 可体验 |
| 分数的加减法 | 数学 | DragDrop | ✅ 可体验 |
| 浮力原理 | 物理 | DragDrop | ✅ 可体验 |
| 光合作用 | 生物 | AnimationDemo | ✅ 可体验 |
| 水的三态变化 | 科学 | AnimationDemo | ✅ 可体验 |

## 开发进度

- [x] 项目搭建
- [x] 首页开发（输入框 + 热门标签）
- [x] 音效系统
- [x] 知识点分析
- [x] AI 接口封装
- [x] Quiz 选择题组件
- [x] SliderInteract 滑块组件
- [x] DragDrop 拖拽组件
- [x] AnimationDemo 动画组件
- [x] ComponentLoader 动态加载器
- [x] 简单结果显示
- [x] 加载动画
- [ ] 响应式布局优化
- [ ] 真实 AI API 调用（需配置 Key）
- [ ] 更多知识点支持

## 文档

- [需求文档](./docs/需求文档.md) - 详细的项目需求说明
- [开发交接文档](./docs/开发交接文档.md) - 开发过程和技术决策记录
- [项目交付说明](./docs/项目交付说明.md) - 快速上手指南

## 使用演示

1. 运行 `npm install` 安装依赖
2. 运行 `npm run dev` 启动开发服务器
3. 访问 http://localhost:3000
4. 输入预设知识点（如"圆的面积公式"）或点击热门标签
5. 体验交互式学习内容和音效反馈

## 下一步计划

- 配置真实 AI API Key
- 响应式布局优化
- 增加更多知识点支持
- 历史记录功能
- 错误处理和重试机制
- 性能优化

## 许可证

MIT

## 联系方式

开发者：Claude (AI Assistant)
