# 新闻聚合网站 (News Aggregator)

基于 **Deno 2.0 + Fresh 框架** 构建的技术新闻聚合网站，聚合 Hacker News、Dev.to、GitHub Trending 三大数据源。

## 功能特性

- 📰 **多源聚合**: 同时聚合 Hacker News、Dev.to、GitHub Trending 三个 RSS/JSON 源
- ⏰ **定时抓取**: 使用 Deno Cron 每小时自动抓取最新文章
- 💾 **Deno KV 存储**: 高性能键值存储，无需外部数据库
- 🔍 **关键词搜索**: 支持按标题、摘要、作者搜索文章
- 📑 **Tab 分类**: 按来源分类展示，切换自如
- 📖 **正文提取**: 服务端渲染详情页，自动提取原文主体（去掉导航/广告）
- ❤️ **点赞功能**: 匿名点赞，基于 fingerprint 防重复
- 🏝️ **Islands 架构**: 搜索框和点赞按钮为客户端交互 Island，其余服务端渲染
- 🛡️ **容错降级**: RSS 抓取失败时展示上次缓存数据，错误记录到日志文件

## 技术栈

- **Deno 2.0**: 现代化的 JavaScript/TypeScript 运行时
- **Fresh 1.6**: 基于 Preact 的下一代 Web 框架
- **Deno KV**: 内置的键值数据库
- **Deno Cron**: 内置的定时任务调度器
- **Preact 10.19**: 轻量级 React 替代
- **deno_dom**: Deno DOM 解析库，用于正文提取

## 项目结构

```
.
├── deno.json           # Deno 配置和任务脚本
├── dev.ts              # 开发服务器入口
├── main.ts             # 生产入口
├── fresh.config.ts     # Fresh 配置
├── fresh.gen.ts        # Fresh 自动生成的清单
├── routes/             # 服务端路由
│   ├── _app.tsx        # 应用布局
│   ├── _404.tsx        # 404 页面
│   ├── index.tsx       # 首页（文章列表）
│   ├── article/
│   │   └── [id].tsx    # 文章详情页
│   └── api/
│       ├── like.ts     # 点赞 API
│       └── search.ts   # 搜索 API
├── islands/            # Islands 组件（客户端交互）
│   ├── SearchBox.tsx   # 搜索框
│   └── LikeButton.tsx  # 点赞按钮
├── utils/              # 工具模块
│   ├── types.ts        # 类型定义
│   ├── kv.ts           # Deno KV 数据访问层
│   ├── feeds.ts        # RSS 源配置和抓取
│   ├── readability.ts  # 正文提取算法
│   ├── logger.ts       # 日志模块
│   ├── cron.ts         # Cron 定时任务
│   └── fingerprint.ts  # 用户指纹生成
├── tasks/              # 任务脚本
│   ├── fetch.ts        # 手动抓取文章
│   └── cron.ts         # 本地定时循环
├── static/             # 静态资源
│   └── styles.css      # 样式文件
└── logs/               # 日志目录（运行时自动创建）
```

## 本地开发

### 前置要求

- 安装 Deno 2.0 或更高版本

```bash
# 安装 Deno（如未安装）
curl -fsSL https://deno.land/x/install/install.sh | sh
```

### 初始化

首次运行前，需要先抓取一些文章数据：

```bash
deno task fetch
```

### 启动开发服务器

```bash
deno task dev
# 或
deno task start
```

访问 http://localhost:8000 查看网站

### 其他任务脚本

```bash
# 手动抓取 RSS 源
deno task fetch

# 本地定时抓取（每小时一次）
deno task cron

# 构建生产版本
deno task build

# 预览生产构建
deno task preview
```

## 自定义 RSS 源

编辑 `utils/feeds.ts` 中的 `FEEDS` 数组：

```typescript
export const FEEDS: FeedConfig[] = [
  {
    name: "My Custom Feed",
    type: "rss",  // 或 "json"
    url: "https://example.com/feed.xml",
    source: "myfeed",  // 唯一标识符
  },
  // ...
];
```

## 正文提取算法

项目实现了一个简化版的 Readability 算法，主要特点：

1. **评分机制**: 基于 HTML 标签名、class/id、内容长度等特征评分
2. **去噪过滤**: 自动移除导航、广告、评论等无关内容
3. **内容清洗**: 移除 script、style、iframe 等非正文元素
4. **回退机制**: 提取失败时降级展示文章摘要

算法位于 `utils/readability.ts`。

## 日志系统

日志文件会自动创建在 `logs/` 目录：

- `app.log`: 普通日志（INFO, WARN）
- `error.log`: 错误日志

## Deno Deploy 部署

### 方式一：通过 GitHub 自动部署

1. 将代码推送到 GitHub 仓库
2. 登录 [Deno Deploy](https://deno.com/deploy)
3. 点击 "New Project"
4. 选择你的 GitHub 仓库
5. 配置如下：
   - **Entry Point**: `main.ts`
   - **Build Command**: 留空（或 `deno task build`）
6. 点击 "Link" 完成部署

### 方式二：通过 CLI 部署

```bash
# 1. 安装 deployctl
deno install -A -r https://deno.land/x/deploy/deployctl.ts

# 2. 登录（需要访问浏览器获取 token）
deployctl login

# 3. 部署项目
deployctl deploy \
  --project=your-project-name \
  --entrypoint=main.ts \
  --include=routes/,islands/,utils/,static/,deno.json,fresh.gen.ts \
  --prod
```

### 部署注意事项

1. **Deno Cron**: 在 Deno Deploy 环境中会自动启用（通过 `DENO_DEPLOYMENT_ID` 环境变量检测）
2. **Deno KV**: Deno Deploy 提供托管的 KV 存储，无需额外配置
3. **环境变量**: 如需配置，可在 Deno Deploy 控制面板设置
4. **Cold Start**: 首次访问可能较慢，但 Deno Deploy 会保持实例活跃

### 部署后检查

1. 首次部署后，需要手动触发一次抓取（调用项目内的 `tasks/fetch.ts` 或在本地运行 `deno task fetch` 后推送到 Deploy）
2. 确认 Cron 任务在 Deploy 后台显示为激活状态
3. 检查日志确认抓取正常工作

## API 接口

### 搜索文章

```
GET /api/search?q=关键字
```

响应：
```json
{
  "articles": [
    {
      "id": "...",
      "title": "...",
      "url": "...",
      "source": "hackernews",
      ...
    }
  ]
}
```

### 点赞文章

```
POST /api/like
Content-Type: application/json

{
  "articleId": "文章 ID"
}
```

响应：
```json
{
  "likes": 42
}
```

## 性能优化建议

1. **缓存策略**: 可在 KV 中缓存正文提取结果，减少重复请求
2. **并发控制**: 抓取时限制并发数，避免被目标服务器限流
3. **索引优化**: 搜索功能可考虑引入更高效的全文索引
4. **分页**: 文章较多时实现分页加载

## 许可证

MIT License
