
# 小明智能体 · AI 智能待办清单

![Node.js](https://img.shields.io/badge/Node.js-24.12%2B-green)
![TypeScript](https://img.shields.io/badge/TypeScript-Blue?color=3178C6)
![React](https://img.shields.io/badge/Frontend-React-61DAFB)
![DeepSeek](https://img.shields.io/badge/AI-DeepSeek-4169E1)
![Tests](https://img.shields.io/badge/Tests-9%20Passed-success)

## 项目介绍

本项目基于词元启明（Tokenow）提供的待办清单模板开发，
是一款支持中文自然语言交互的 AI 任务管理智能体。

用户可以通过日常对话创建、查询、完成和删除任务，
也可以管理截止日期、优先级、工作量和子任务。

系统提供可视化任务管理面板，使用户能够直观地查看
任务状态、完成进度和逾期情况。

## 界面展示

### 1. 智能任务管理面板

支持任务统计、完成进度、搜索筛选、优先级排序及逾期提醒。

![智能任务管理面板](docs/dashboard.png)

### 2. AI 自然语言交互

通过中文自然语言创建任务，并自动识别截止日期和优先级。

![AI 自然语言交互](docs/ai-chat.png)

### 3. 子任务管理

支持子任务拆分、独立完成状态及可视化进度展示。

![子任务管理](docs/subtasks.png)

## 功能列表

### 基础功能

- [x] 通过中文对话创建任务
- [x] 查询全部任务及完成状态
- [x] 标记任务为已完成
- [x] 删除指定任务
- [x] 本地 JSON 数据持久化

### 扩展功能

- [x] 一次创建多个任务
- [x] 自然语言日期识别
- [x] 查询今天到期的任务
- [x] 查询未完成的逾期任务
- [x] 高、中、低优先级
- [x] 小、中、大工作量
- [x] 创建、添加、完成和删除子任务
- [x] 子任务完成进度统计
- [x] 任务名称歧义检测
- [x] 可视化任务管理面板
- [x] 任务搜索与状态筛选
- [x] 任务自动排序
- [x] 通过复选框完成或重新开启任务
- [x] 聊天与任务面板同步
- [x] 后端操作结果验证
- [x] 扩展自动化测试

## 技术栈

| 技术 | 用途 |
| --- | --- |
| Node.js | 服务端运行环境 |
| TypeScript | 类型安全与业务逻辑 |
| React | 用户交互界面 |
| Express | REST API |
| DeepSeek | 自然语言意图识别 |
| Function Calling | 结构化操作规划 |
| Zod | 输入与模型参数校验 |
| JSON | 本地持久化存储 |
| esbuild | 前端构建 |
| Node Test Runner | 自动化测试 |

## 系统架构

```mermaid
flowchart TD
    A[用户中文输入] --> B[React 聊天界面]
    B --> C[AI Agent]
    C --> D[DeepSeek Function Calling]
    D --> E[Zod 参数校验]
    E --> F[任务匹配与业务逻辑]
    F --> G[REST API]
    G --> H[JSON 持久化存储]
    H --> I[操作结果验证]
    I --> J[中文回复]
    J --> B
    G --> K[可视化任务面板]
    K --> G
```

DeepSeek 负责理解用户意图并生成结构化操作计划，
TypeScript 负责校验参数、匹配任务、执行操作和验证结果。

任务状态以实际存储数据为准，而不是以模型生成的
自然语言回复为准。

## 快速开始

### 1. 环境要求

- Node.js 24.12 或更高版本
- npm
- Git
- 可用的 DeepSeek API Key

### 2. 克隆项目

```bash
git clone https://github.com/zineelabiddine/tokenow-todo-agent.git
cd tokenow-todo-agent
```

### 3. 安装依赖

```bash
npm ci
```

### 4. 配置环境变量

Windows PowerShell：

```powershell
Copy-Item .env.example .env
```

Linux / macOS：

```bash
cp .env.example .env
```

编辑 `.env`：

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_MODEL=deepseek-flash
```

请使用自己的 API Key，并确保账户余额充足。

不要将 `.env` 或真实 API Key 提交到 GitHub。

### 5. 启动项目

```bash
npm run dev
```

如果 Windows PowerShell 限制 npm 脚本执行，
可以使用：

```powershell
npm.cmd run dev
```

在浏览器中打开：

http://127.0.0.1:3000

## 使用示例

| 用户输入 | 功能 |
| --- | --- |
| 帮我记一下买牛奶 | 创建任务 |
| 再记一条取快递 | 创建任务 |
| 我有哪些任务？ | 查询任务 |
| 牛奶买好了 | 完成任务 |
| 取快递这条删掉吧 | 删除任务 |
| 帮我记一下学习Java和学习Python | 创建多个任务 |
| 明天交报告，优先级高，工作量大 | 创建带扩展属性的任务 |
| 今天有哪些任务到期？ | 查询今日任务 |
| 有哪些任务逾期了？ | 查询逾期任务 |
| 记一下准备答辩，分为制作PPT和模拟答辩 | 创建子任务 |
| 准备答辩的子任务制作PPT完成了 | 完成子任务 |

## 可视化任务面板

任务面板支持：

- 全部任务、待完成、已完成和逾期任务统计。
- 总体任务完成率。
- 任务名称搜索。
- 按任务状态及截止日期筛选。
- 优先级、工作量和截止日期展示。
- 子任务完成进度。
- 通过复选框更新任务完成状态。
- 聊天操作后的任务数据刷新。

排序规则依次考虑完成状态、逾期状态、
优先级和截止日期。

## 项目结构

```text
tokenow-todo-agent/
├── public/
│   └── style.css
├── server/
│   ├── agent.ts
│   ├── app.ts
│   ├── app.test.ts
│   ├── index.ts
│   ├── model.ts
│   ├── tasks.ts
│   ├── task-store.ts
│   └── openapi.yaml
├── shared/
├── src/
│   ├── App.tsx
│   ├── TaskDashboard.tsx
│   └── main.tsx
├── .env.example
├── README.md
├── SUBMIT.md
└── package.json
```

## API 接口

| 方法 | 路径 | 功能 |
| --- | --- | --- |
| GET | /api/tasks | 查询任务 |
| POST | /api/tasks | 创建任务 |
| PATCH | /api/tasks/:id | 更新任务 |
| DELETE | /api/tasks/:id | 删除任务 |
| POST | /api/chat | 智能体对话 |

详细任务接口定义见
[OpenAPI 文档](server/openapi.yaml)。

## 数据存储

任务数据保存在本地 `data/tasks.json` 文件中。

扩展字段采用可选属性设计，
兼容未设置截止日期、优先级和子任务的基础任务。

## 测试与验证

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

当前测试结果：

| 检查项目 | 结果 |
| --- | --- |
| TypeScript 类型检查 | 通过 |
| ESLint 替代工具 Oxlint | 0 警告，0 错误 |
| 自动化测试 | 9/9 通过 |
| 前端构建 | 通过 |

自动化测试覆盖任务 API、参数校验、扩展字段、
子任务管理、数据持久化和向后兼容性。

测试使用独立的临时存储，不调用真实 DeepSeek API，
不会产生模型调用费用。

## 当前限制

- 当前系统面向本地单用户使用。
- 截止日期精确到天，不支持具体时刻。
- 相对日期基于服务端本地时间。
- 自然语言识别仍依赖模型的理解能力。
- 歧义任务需要用户提供更明确的名称。
- 自动化测试主要覆盖 API 和数据存储，
  尚未覆盖全部模型交互和前端操作。

## 项目来源

本项目基于词元启明提供的编程实战题模板开发。

原始模板：
https://github.com/TokeNow/todo-agent
